import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { dayKey } from '../log/log.service.js';
import { startOfLocalDay } from '../tasks/recurrence.js';
import { API_GUIDE } from './guide.js';

interface Ctx {
  base: string;
  token: string;
}

type Json = Record<string, unknown>;

/** Paths the general tool may not touch: sign-in, app approval, scheduled jobs and this endpoint. */
const BLOCKED = /^\/(auth\/(?!me$)|oauth\/|cron\/|mcp|\.well-known)/;

const text = (data: unknown) => {
  const s = typeof data === 'string' ? data : JSON.stringify(data, null, 1);
  return { content: [{ type: 'text' as const, text: s.length > 60_000 ? `${s.slice(0, 60_000)}\n…(truncated; ask for less, e.g. a smaller date range)` : s }] };
};
const fail = (e: unknown) => ({ ...text(`Error: ${(e as Error).message}`), isError: true });

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const inline = (s: string) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

/** Light Markdown (headings, lists, checklists, bold, italic, code, links) to the HTML the notes editor uses. */
export function markdownToHtml(md: string) {
  const out: string[] = [];
  let list: 'ul' | 'ol' | 'task' | null = null;
  const close = () => {
    if (list) out.push(list === 'ol' ? '</ol>' : '</ul>');
    list = null;
  };
  const open = (kind: 'ul' | 'ol' | 'task') => {
    if (list === kind) return;
    close();
    out.push(kind === 'ol' ? '<ol>' : kind === 'task' ? '<ul data-type="taskList">' : '<ul>');
    list = kind;
  };
  for (const raw of md.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd();
    let m: RegExpExecArray | null;
    if (!line.trim()) close();
    else if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) {
      close();
      out.push(`<h${m[1]!.length}>${inline(m[2]!)}</h${m[1]!.length}>`);
    } else if ((m = /^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/.exec(line))) {
      open('task');
      out.push(`<li data-type="taskItem" data-checked="${m[1] !== ' '}"><p>${inline(m[2]!)}</p></li>`);
    } else if ((m = /^\s*[-*]\s+(.*)$/.exec(line))) {
      open('ul');
      out.push(`<li><p>${inline(m[1]!)}</p></li>`);
    } else if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) {
      open('ol');
      out.push(`<li><p>${inline(m[1]!)}</p></li>`);
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      close();
      out.push(`<blockquote><p>${inline(m[1]!)}</p></blockquote>`);
    } else {
      close();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  close();
  return out.join('') || '<p></p>';
}

/** A Lagos date (and optional HH:MM time) as an exact moment. */
const moment = (day: string, time?: string) => {
  const [h, m] = (time ?? '00:00').split(':').map(Number) as [number, number];
  return new Date(startOfLocalDay(day).getTime() + (h * 60 + m) * 60_000);
};

const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const TIME = z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM (24-hour)');
const ID = z.string().uuid();

export function registerTools(server: McpServer, ctx: Ctx) {
  const call = async <T = Json>(method: string, path: string, body?: unknown): Promise<T> => {
    const res = await fetch(`${ctx.base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${ctx.token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });
    const data = res.headers.get('content-type')?.includes('json') ? ((await res.json()) as Json) : { text: await res.text() };
    if (!res.ok) {
      const msg = data.message;
      throw new Error(`${res.status} ${Array.isArray(msg) ? msg.join('; ') : ((msg as string) ?? res.statusText)}`);
    }
    return data as T;
  };
  const run =
    <A>(fn: (args: A) => Promise<unknown>) =>
    async (args: A) => {
      try {
        return text(await fn(args));
      } catch (e) {
        return fail(e);
      }
    };

  const findPerson = async (name?: string) => {
    if (!name) return undefined;
    const { people } = await call<{ people: { id: string; name: string; isSelf: boolean }[] }>('GET', '/people');
    const n = name.trim().toLowerCase();
    const hit = ['me', 'myself', 'self'].includes(n) ? people.find((p) => p.isSelf) : people.find((p) => p.name.toLowerCase() === n);
    if (hit) return hit.id;
    const { person } = await call<{ person: { id: string } }>('POST', '/people', { name: name.trim() });
    return person.id;
  };

  server.registerTool(
    'get_overview',
    {
      title: 'Overview of today',
      description: "Today's tasks and events, overdue tasks, this year's goals, the streak, unread messages and this month's spending.",
      annotations: { readOnlyHint: true },
    },
    run(async () => {
      const today = dayKey(new Date());
      const from = startOfLocalDay(today);
      const to = new Date(from.getTime() + 86_400_000);
      const year = Number(today.slice(0, 4)) + (today.slice(5, 7) === '12' ? 1 : 0);
      const [open, todays, goals, log, inbox, spend, opps] = await Promise.all([
        call<{ tasks: Json[] }>('GET', '/tasks'),
        call<{ tasks: Json[] }>('GET', `/tasks?from=${from.toISOString()}&to=${to.toISOString()}`),
        call<{ goals: Json[] }>('GET', `/goals?year=${year}`),
        call<Json>('GET', '/log/summary'),
        call<{ messages: { read: boolean }[] }>('GET', '/messages'),
        call<{ expenses: { amount: number; currency: string }[] }>('GET', `/expenses?from=${today.slice(0, 8)}01&to=${today}`),
        call<{ opportunities: Json[] }>('GET', '/opportunities'),
      ]);
      const soon = new Date(from.getTime() + 30 * 86_400_000).toISOString().slice(0, 10);
      const active = (o: Json) => !['attended', 'won', 'unsuccessful', 'skipped'].includes(o.status as string);
      const slim = (t: Json) => ({ id: t.id, title: t.title, kind: t.kind, status: t.status, priority: t.priority, startAt: t.startAt, allDay: t.allDay, repeat: t.repeat });
      const spent: Record<string, number> = {};
      for (const e of spend.expenses) spent[e.currency] = (spent[e.currency] ?? 0) + e.amount;
      return {
        today,
        timeZone: 'Africa/Lagos',
        today_items: todays.tasks.filter((t) => t.status !== 'done').map(slim),
        overdue: open.tasks.filter((t) => t.status !== 'done' && t.kind === 'task' && t.repeat === 'none' && t.startAt && new Date(t.startAt as string) < from).map(slim),
        undated_open_tasks: open.tasks.filter((t) => t.status !== 'done' && !t.startAt).length,
        goals: goals.goals.map((g) => ({ id: g.id, title: g.title, year: g.year, status: g.status, progress: g.progress, priority: g.priority })),
        streak: log.streak,
        unread_messages: inbox.messages.filter((m) => !m.read).length,
        spent_this_month: spent,
        opportunity_deadlines_next_30_days: opps.opportunities.filter((o) => active(o) && o.deadline && (o.deadline as string) >= today && (o.deadline as string) <= soon).map((o) => ({ id: o.id, name: o.name, deadline: o.deadline, status: o.status, nextAction: o.nextAction })),
        opportunity_events_next_30_days: opps.opportunities.filter((o) => active(o) && o.startDate && (o.startDate as string) >= today && (o.startDate as string) <= soon).map((o) => ({ id: o.id, name: o.name, startDate: o.startDate, location: o.location, status: o.status })),
      };
    }),
  );

  server.registerTool(
    'search',
    { title: 'Search The Office', description: 'Search notes, tasks, events, goals, learning, spaces, folders, shopping, expenses and messages.', inputSchema: { query: z.string().min(2).max(100) }, annotations: { readOnlyHint: true } },
    run(({ query }) => call('GET', `/search?q=${encodeURIComponent(query)}`)),
  );

  server.registerTool(
    'create_task',
    {
      title: 'Create a task or event',
      description: 'Add a task (or a calendar event) for the owner. Without a date it is an undated to-do. Times are Lagos time.',
      inputSchema: {
        title: z.string().min(1).max(300),
        kind: z.enum(['task', 'event']).optional(),
        description: z.string().max(10000).optional(),
        date: DAY.optional().describe('YYYY-MM-DD'),
        time: TIME.optional().describe('HH:MM start time; leave out for all day'),
        durationMinutes: z.number().int().min(5).max(24 * 60).optional().describe('For events; default 60'),
        priority: z.enum(['low', 'medium', 'high']).optional(),
        repeat: z.enum(['none', 'daily', 'weekdays', 'weekly', 'monthly']).optional(),
        remindMinutes: z.number().int().min(0).max(10080).optional().describe('Remind this many minutes before'),
        forPerson: z.string().max(60).optional().describe('Who it is for, e.g. "The Chairman" (created if new); default the owner'),
        spaceId: ID.optional(),
        goalId: ID.optional(),
      },
    },
    run(async (a) => {
      const startAt = a.date ? moment(a.date, a.time) : undefined;
      const endAt = startAt && a.time && (a.kind === 'event' || a.durationMinutes) ? new Date(startAt.getTime() + (a.durationMinutes ?? 60) * 60_000) : undefined;
      return call('POST', '/tasks', {
        title: a.title,
        kind: a.kind,
        description: a.description,
        startAt,
        endAt,
        allDay: !a.time,
        priority: a.priority,
        repeat: a.repeat,
        remindMinutes: a.remindMinutes,
        personId: await findPerson(a.forPerson),
        spaceId: a.spaceId,
        goalId: a.goalId,
      });
    }),
  );

  server.registerTool(
    'update_task',
    {
      title: 'Update or complete a task',
      description: 'Change a task or event, e.g. mark it done (status "done"), rename it or move its date.',
      inputSchema: {
        id: ID,
        status: z.enum(['todo', 'active', 'done']).optional(),
        title: z.string().min(1).max(300).optional(),
        description: z.string().max(10000).optional(),
        priority: z.enum(['low', 'medium', 'high']).optional(),
        date: DAY.optional(),
        time: TIME.optional(),
      },
    },
    run(async (a) => {
      const startAt = a.date ? moment(a.date, a.time) : undefined;
      return call('PATCH', `/tasks/${a.id}`, { status: a.status, title: a.title, description: a.description, priority: a.priority, startAt, allDay: a.date ? !a.time : undefined });
    }),
  );

  server.registerTool(
    'create_note',
    {
      title: 'Write a note',
      description: 'Create a note. Content is Markdown (headings, lists, "- [ ]" checklists, bold, italic, links).',
      inputSchema: { title: z.string().max(300), content: z.string().max(200_000), spaceId: ID.optional(), folderId: ID.optional(), pinned: z.boolean().optional() },
    },
    run((a) => call('POST', '/notes', { title: a.title, content: markdownToHtml(a.content), text: a.content, spaceId: a.spaceId, folderId: a.folderId, pinned: a.pinned })),
  );

  server.registerTool(
    'log_expense',
    {
      title: 'Log an expense',
      description: 'Record money spent. Category is matched by name (e.g. "Food & drinks", "Transport", "Family"); forPerson by name ("me" for the owner, e.g. "Mom").',
      inputSchema: {
        item: z.string().min(1).max(160),
        amount: z.number().positive().max(1e11),
        currency: z.enum(['NGN', 'AED', 'USD', 'CNY', 'EUR', 'GBP']).optional().describe('Default NGN'),
        category: z.string().max(40).optional(),
        forPerson: z.string().max(60).optional(),
        date: DAY.optional().describe('Default today'),
        note: z.string().max(2000).optional(),
      },
    },
    run(async (a) => {
      let categoryId: string | undefined;
      if (a.category) {
        const { categories } = await call<{ categories: { id: string; name: string }[] }>('GET', '/expense-categories');
        const n = a.category.trim().toLowerCase();
        const hit = categories.find((c) => c.name.toLowerCase() === n) ?? categories.find((c) => c.name.toLowerCase().includes(n) || n.includes(c.name.toLowerCase()));
        if (!hit) throw new Error(`No category called "${a.category}". Categories: ${categories.map((c) => c.name).join(', ')}. Use one of these, or create one with office_api POST /expense-categories.`);
        categoryId = hit.id;
      }
      return call('POST', '/expenses', {
        item: a.item,
        amount: a.amount,
        currency: a.currency,
        day: a.date ?? dayKey(new Date()),
        categoryId,
        personId: await findPerson(a.forPerson ?? 'me'),
        note: a.note,
      });
    }),
  );

  server.registerTool(
    'create_goal',
    {
      title: 'Create a goal',
      description: 'Add a yearly goal, optionally with milestones.',
      inputSchema: {
        title: z.string().min(1).max(200),
        year: z.number().int().min(2000).max(2100),
        description: z.string().max(5000).optional(),
        priority: z.enum(['low', 'medium', 'high']).optional(),
        milestones: z.array(z.string().min(1).max(200)).max(30).optional(),
      },
    },
    run(async (a) => {
      const { goal } = await call<{ goal: { id: string } }>('POST', '/goals', { title: a.title, year: a.year, description: a.description, priority: a.priority });
      let last: unknown = { goal };
      for (const title of a.milestones ?? []) last = await call('POST', `/goals/${goal.id}/milestones`, { title });
      return last;
    }),
  );

  server.registerTool(
    'add_shopping_item',
    {
      title: 'Add to the shopping list',
      description: 'Add something to buy.',
      inputSchema: {
        name: z.string().min(1).max(160),
        quantity: z.number().int().min(1).max(999).optional(),
        price: z.number().min(0).optional().describe('Price per item'),
        currency: z.enum(['NGN', 'AED', 'USD', 'CNY', 'EUR', 'GBP']).optional(),
        category: z.string().max(60).optional(),
        url: z.string().url().optional(),
        notes: z.string().max(5000).optional(),
        priority: z.enum(['low', 'medium', 'high']).optional(),
      },
    },
    run((a) => call('POST', '/shopping', a)),
  );

  server.registerTool(
    'add_log_entry',
    {
      title: 'Add to the daily log',
      description: 'Record something done on a day, and optionally set the mood (1-5) or reflection for that day.',
      inputSchema: { text: z.string().max(1000).optional(), date: DAY.optional().describe('Default today'), mood: z.number().int().min(1).max(5).optional(), reflection: z.string().max(5000).optional() },
    },
    run(async (a) => {
      const day = a.date ?? dayKey(new Date());
      const out: Json = {};
      if (a.text) out.entry = await call('POST', `/log/days/${day}/entries`, { text: a.text });
      if (a.mood !== undefined || a.reflection !== undefined) out.day = await call('PUT', `/log/days/${day}`, { mood: a.mood, reflection: a.reflection });
      return Object.keys(out).length ? out : 'Nothing to log: give text, mood or reflection.';
    }),
  );

  server.registerTool(
    'api_guide',
    { title: 'API guide', description: 'Every endpoint and field of The Office API, for use with office_api.', annotations: { readOnlyHint: true } },
    () => text(API_GUIDE),
  );

  server.registerTool(
    'office_api',
    {
      title: 'Do anything in The Office',
      description:
        'Call any endpoint of The Office API, with the same access the owner has when signed in: read, create, update or delete spaces, folders, notes, tasks, events, people, goals, milestones, log days, learning, shopping, expenses, categories, ventures and messages. Read api_guide first. Ask the owner before deleting.',
      inputSchema: {
        method: z.enum(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']),
        path: z.string().regex(/^\/[A-Za-z0-9\-._~/?=&%:,+]*$/, 'A path like /tasks or /goals?year=2027').max(500),
        body: z.record(z.string(), z.unknown()).optional(),
      },
      annotations: { destructiveHint: true },
    },
    run(async ({ method, path, body }) => {
      if (BLOCKED.test(path) || path.includes('..')) throw new Error('That path is not available to connected apps.');
      return call(method, path, body);
    }),
  );
}
