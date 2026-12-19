import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray, isNotNull, lt, ne, or, isNull, gte } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { mailLog, messages, opportunities, people, tasks, type Task } from '../db/schema.js';
import { GoalsService } from '../goals/goals.service.js';
import { dayKey, LogService } from '../log/log.service.js';
import { esc, layout, MailService, type Mail } from '../mail/mail.service.js';
import { OFFICE_TZ, occurrencesBetween, startOfLocalDay } from '../tasks/recurrence.js';

const DAY = 86_400_000;
/** Reminders older than this when a check runs are skipped rather than sent late. */
const REMINDER_WINDOW = 90 * 60_000;

const time = new Intl.DateTimeFormat('en-GB', { timeZone: OFFICE_TZ, hour: '2-digit', minute: '2-digit' });
const date = new Intl.DateTimeFormat('en-GB', { timeZone: OFFICE_TZ, weekday: 'short', day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('en-GB', { timeZone: OFFICE_TZ, weekday: 'long', day: 'numeric', month: 'long' });
const site = () => process.env.SITE_URL ?? 'https://tekenateifranklyn.tech';

interface Line {
  title: string;
  when: string;
  who?: string;
  high?: boolean;
}

/** In December the digest looks ahead to next year's goals. */
const goalYear = (day: string) => Number(day.slice(0, 4)) + (day.slice(5, 7) === '12' ? 1 : 0);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function list(heading: string, lines: Line[]) {
  if (!lines.length) return '';
  const items = lines
    .map(
      (l) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#71717a;font-size:13px;white-space:nowrap;vertical-align:top">${esc(l.when)}</td>` +
        `<td style="padding:6px 0;font-size:14px">${l.high ? '<span style="color:#dc2626">●</span> ' : ''}${esc(l.title)}` +
        `${l.who ? ` <span style="color:#71717a">· ${esc(l.who)}</span>` : ''}</td></tr>`,
    )
    .join('');
  return `<h2 style="margin:20px 0 6px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#71717a">${esc(heading)}</h2><table style="border-collapse:collapse;width:100%">${items}</table>`;
}

const textList = (heading: string, lines: Line[]) =>
  lines.length ? `\n${heading.toUpperCase()}\n${lines.map((l) => `- ${l.when}  ${l.title}${l.who ? ` (${l.who})` : ''}`).join('\n')}\n` : '';

/** The daily digest and reminder emails. */
@Injectable()
export class DigestService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly mail: MailService,
    private readonly goals: GoalsService,
    private readonly log: LogService,
  ) {}

  private async names() {
    const rows = await this.db.select({ id: people.id, name: people.name, isSelf: people.isSelf }).from(people);
    return new Map(rows.filter((p) => !p.isSelf).map((p) => [p.id, p.name]));
  }

  /** Builds today's digest (or another day's, for testing). */
  async build(now = new Date()): Promise<Mail & { day: string; empty: boolean }> {
    const day = dayKey(now);
    const from = startOfLocalDay(day);
    const to = startOfLocalDay(dayKey(new Date(from.getTime() + DAY + 3 * 3_600_000)));
    const open = await this.db
      .select()
      .from(tasks)
      .where(
        and(
          ne(tasks.status, 'done'),
          isNotNull(tasks.startAt),
          or(and(gte(tasks.startAt, new Date(from.getTime() - 400 * DAY)), lt(tasks.startAt, to)), ne(tasks.repeat, 'none')),
        ),
      );
    const who = await this.names();
    const line = (t: Task, start: Date, when?: string): Line => ({
      title: t.title,
      when: when ?? (t.allDay ? 'All day' : time.format(start)),
      who: t.personId ? who.get(t.personId) : undefined,
      high: t.priority === 'high',
    });

    const today = occurrencesBetween(open, from, to);
    const events = today.filter((o) => o.item.kind === 'event').map((o) => line(o.item, o.start));
    const todos = today.filter((o) => o.item.kind === 'task').map((o) => line(o.item, o.start));
    const overdue = open
      .filter((t) => t.kind === 'task' && t.repeat === 'none' && t.startAt! < from)
      .map((t) => line(t, t.startAt!, date.format(t.startAt!)));
    const reminders = today
      .filter((o) => o.item.remindMinutes !== null)
      .map((o) => line(o.item, new Date(o.start.getTime() - o.item.remindMinutes! * 60_000), time.format(new Date(o.start.getTime() - o.item.remindMinutes! * 60_000))));

    const [{ goals }, summary, unread] = await Promise.all([
      this.goals.list(goalYear(day)).then((goals) => ({ goals })),
      this.log.summary(),
      this.db.$count(messages, eq(messages.read, false)),
    ]);
    const active = goals.filter((g) => g.status === 'active').slice(0, 5);

    // Opportunities: deadlines in the next week, and events starting today.
    const weekOut = dayKey(new Date(now.getTime() + 7 * DAY));
    const opps = (await this.db.select().from(opportunities)).filter((o) => !['attended', 'won', 'unsuccessful', 'skipped'].includes(o.status));
    const oppLines: Line[] = [
      ...opps
        .filter((o) => o.deadline && o.deadline >= day && o.deadline <= weekOut)
        .sort((a, b) => a.deadline!.localeCompare(b.deadline!))
        .map((o) => ({ title: `${o.name}: deadline`, when: o.deadline === day ? 'Today' : date.format(new Date(`${o.deadline}T12:00:00Z`)), high: true })),
      ...opps.filter((o) => o.startDate === day).map((o) => ({ title: `${o.name}${o.location ? ` (${o.location})` : ''}`, when: 'Starts today' })),
    ];

    const bits = [plural(todos.length, 'task'), events.length ? plural(events.length, 'event') : '', overdue.length ? `${overdue.length} overdue` : '']
      .filter(Boolean)
      .join(', ');
    const subject = `Your day, ${date.format(now)}: ${bits}`;
    const empty = !todos.length && !events.length && !overdue.length;

    const goalHtml = active.length
      ? `<h2 style="margin:20px 0 6px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#71717a">Goals for ${goalYear(day)}</h2>` +
        active
          .map(
            (g) =>
              `<div style="margin:8px 0"><div style="font-size:14px">${esc(g.title)} <span style="color:#71717a">${g.progress}%</span></div>` +
              `<div style="height:6px;background:#f4f4f5;border-radius:3px;margin-top:4px"><div style="height:6px;width:${g.progress}%;background:#2563eb;border-radius:3px"></div></div></div>`,
          )
          .join('')
      : '';
    const intro = empty
      ? '<p style="margin:0;font-size:14px;color:#52525b">Nothing is planned for today. A clear day.</p>'
      : `<p style="margin:0;font-size:14px;color:#52525b">${esc(bits.charAt(0).toUpperCase() + bits.slice(1))} today.</p>`;
    const footer = [
      summary.streak.current ? `${plural(summary.streak.current, 'day')} streak, keep it going.` : 'Log something today to start a streak.',
      unread ? `${plural(unread, 'unread message')} in your inbox.` : '',
    ].filter(Boolean);

    const html = layout(
      longDate.format(now),
      intro +
        list('Events', events) +
        list('Tasks', todos) +
        list('Overdue', overdue) +
        list('Reminders', reminders) +
        list('Opportunities', oppLines) +
        goalHtml +
        `<p style="margin:20px 0 0;font-size:13px;color:#52525b">${footer.map(esc).join('<br>')}</p>`,
    );
    const text =
      `${longDate.format(now)}\n${empty ? 'Nothing is planned for today.' : bits}\n` +
      textList('Events', events) +
      textList('Tasks', todos) +
      textList('Overdue', overdue) +
      textList('Reminders', reminders) +
      textList('Opportunities', oppLines) +
      (active.length ? `\nGOALS\n${active.map((g) => `- ${g.title}: ${g.progress}%`).join('\n')}\n` : '') +
      `\n${footer.join('\n')}\n\n${site()}/office`;
    return { subject, html, text, day, empty };
  }

  /** Records a key; false if it was already there (so the email was already sent). */
  private async claim(key: string) {
    const rows = await this.db.insert(mailLog).values({ key }).onConflictDoNothing().returning();
    return rows.length > 0;
  }

  private async release(key: string) {
    await this.db.delete(mailLog).where(eq(mailLog.key, key));
  }

  /** Sends today's digest once. */
  async sendDigest(now = new Date()) {
    const digest = await this.build(now);
    const key = `digest:${digest.day}`;
    if (!(await this.claim(key))) return { sent: false, reason: 'already sent today' };
    const sent = await this.mail.send(digest);
    if (!sent) await this.release(key);
    return { sent };
  }

  /** Emails every reminder that has come due and hasn't been sent yet. */
  async sendReminders(now = new Date()) {
    const items = await this.db
      .select()
      .from(tasks)
      .where(and(ne(tasks.status, 'done'), isNotNull(tasks.startAt), isNotNull(tasks.remindMinutes), or(isNull(tasks.repeatUntil), gte(tasks.repeatUntil, new Date(now.getTime() - DAY)))));
    const due = occurrencesBetween(items, new Date(now.getTime() - REMINDER_WINDOW), new Date(now.getTime() + 8 * DAY)).filter((o) => {
      const at = o.start.getTime() - o.item.remindMinutes! * 60_000;
      return at <= now.getTime() && at > now.getTime() - REMINDER_WINDOW;
    });
    if (!due.length) return { sent: 0 };
    const keys = due.map((o) => `reminder:${o.item.id}:${o.start.toISOString()}`);
    const done = new Set((await this.db.select().from(mailLog).where(inArray(mailLog.key, keys))).map((r) => r.key));
    const fresh = due.filter((_, i) => !done.has(keys[i]!));
    if (!fresh.length) return { sent: 0 };
    const freshKeys = fresh.map((o) => `reminder:${o.item.id}:${o.start.toISOString()}`);
    const claimed = await this.db.insert(mailLog).values(freshKeys.map((key) => ({ key }))).onConflictDoNothing().returning();
    const mine = fresh.filter((_, i) => claimed.some((c) => c.key === freshKeys[i]));
    if (!mine.length) return { sent: 0 };

    const who = await this.names();
    const lines = mine.map((o) => ({
      title: o.item.title,
      when: o.item.allDay ? date.format(o.start) : `${date.format(o.start)}, ${time.format(o.start)}`,
      who: o.item.personId ? who.get(o.item.personId) : undefined,
      high: o.item.priority === 'high',
    }));
    const first = mine[0]!.item;
    const subject = mine.length === 1 ? `Reminder: ${first.title}` : `${mine.length} reminders: ${first.title} and more`;
    const sent = await this.mail.send({
      subject,
      html: layout(mine.length === 1 ? first.title : 'Coming up', list(mine.length === 1 ? 'When' : 'Reminders', lines) + (mine.length === 1 && first.description ? `<p style="font-size:14px;color:#52525b">${esc(first.description)}</p>` : '')),
      text: textList('Reminders', lines) + `\n${site()}/office/calendar`,
    });
    if (!sent) for (const k of claimed) await this.release(k.key);
    return { sent: sent ? mine.length : 0 };
  }

  /** Lets the owner know a new contact message arrived. */
  async newMessage(m: { name: string; email: string; topic: string; body: string; organisation?: string | null }) {
    return this.mail.send({
      subject: `New message from ${m.name}: ${m.topic}`,
      replyTo: m.email,
      html: layout(
        `New message from ${m.name}`,
        `<p style="margin:0 0 4px;font-size:13px;color:#71717a">${esc(m.email)}${m.organisation ? ` · ${esc(m.organisation)}` : ''} · ${esc(m.topic)}</p>` +
          `<p style="white-space:pre-wrap;font-size:14px;line-height:1.6">${esc(m.body)}</p>` +
          `<p style="font-size:13px"><a href="${site()}/office/inbox" style="color:#2563eb">Open the inbox</a> or just reply to this email.</p>`,
      ),
      text: `${m.name} <${m.email}>${m.organisation ? `, ${m.organisation}` : ''}\n${m.topic}\n\n${m.body}\n\n${site()}/office/inbox`,
    });
  }
}
