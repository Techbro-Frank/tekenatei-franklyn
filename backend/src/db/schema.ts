import { type AnyPgColumn, boolean, index, integer, jsonb, numeric, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * The database blueprint (the "schema"). Each pgTable is one table, and each
 * key inside it is one column.
 *
 * After changing anything here, create a migration (the SQL that updates the
 * real database to match):  npm run db:generate
 */

// One row per message sent through the website's contact form.
export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    organisation: text('organisation'),
    topic: text('topic').notNull(),
    body: text('body').notNull(),
    read: boolean('read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('messages_created_at_idx').on(table.createdAt)],
);

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

// The Office owner account. There is no sign-up: the one account is created
// with `npm run owner:create`. Only a scrypt hash of the password is stored.
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  // Brute-force protection: too many wrong passwords locks the account for a while.
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// One row per signed-in browser. The cookie holds a random token; only its
// SHA-256 hash is stored here, so a database leak can't be used to sign in.
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(), // sha256(token), hex
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
);

export type User = typeof users.$inferSelect;

// Spaces: the big areas of work and life (Franklyn Group, AI Engineering...).
// Icon and colour are short keys the website maps to an icon and a colour.
export const spaces = pgTable('spaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description'),
  icon: text('icon').notNull().default('folder'),
  color: text('color').notNull().default('blue'),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Folders inside a space. parent_id points at another folder (null = top level),
// so folders nest as deep as needed. Deleting a folder deletes what's inside it.
export const folders = pgTable(
  'folders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id').references((): AnyPgColumn => folders.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('folders_space_id_idx').on(table.spaceId), index('folders_parent_id_idx').on(table.parentId)],
);

export type Space = typeof spaces.$inferSelect;
export type Folder = typeof folders.$inferSelect;

// Library: articles, videos, courses, books, documents and links.
// A resource can sit in a space and folder (or neither). Uploaded files live
// in the private Blob store; file_path is the path there.
export const resources = pgTable(
  'resources',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    spaceId: uuid('space_id').references(() => spaces.id, { onDelete: 'set null' }),
    folderId: uuid('folder_id').references(() => folders.id, { onDelete: 'set null' }),
    kind: text('kind').notNull().default('link'), // article | video | course | book | document | link
    title: text('title').notNull(),
    url: text('url'),
    filePath: text('file_path'),
    fileName: text('file_name'),
    fileSize: integer('file_size'),
    description: text('description'),
    image: text('image'), // preview picture from the link
    siteName: text('site_name'),
    author: text('author'),
    status: text('status').notNull().default('want'), // want | active | done
    progress: integer('progress').notNull().default(0), // 0-100, for courses and books
    notes: text('notes'),
    goalId: uuid('goal_id').references((): AnyPgColumn => goals.id, { onDelete: 'set null' }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('resources_space_id_idx').on(table.spaceId), index('resources_folder_id_idx').on(table.folderId)],
);

// Shopping list: things to buy. quantity is how many are wanted, bought how
// many have been bought so far (they can be bought one at a time).
export const shoppingItems = pgTable('shopping_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  category: text('category').notNull().default('Other'),
  quantity: integer('quantity').notNull().default(1),
  bought: integer('bought').notNull().default(0),
  price: numeric('price', { precision: 14, scale: 2, mode: 'number' }), // per item
  currency: text('currency').notNull().default('NGN'),
  size: text('size'),
  url: text('url'), // where to buy it
  imagePath: text('image_path'), // uploaded or pasted picture (Blob store)
  imageUrl: text('image_url'), // or a picture from the web
  notes: text('notes'),
  priority: text('priority').notNull().default('medium'), // low | medium | high
  boughtAt: timestamp('bought_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Resource = typeof resources.$inferSelect;
export type ShoppingItem = typeof shoppingItems.$inferSelect;

// Notes: rich documents (HTML from the editor) filed in a space/folder, plus
// one plain-text notepad (kind = 'notepad'). `text` is a plain copy for search
// and previews.
export const notes = pgTable(
  'notes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind').notNull().default('doc'), // doc | notepad
    spaceId: uuid('space_id').references(() => spaces.id, { onDelete: 'set null' }),
    folderId: uuid('folder_id').references(() => folders.id, { onDelete: 'set null' }),
    title: text('title').notNull().default(''),
    content: text('content').notNull().default(''),
    text: text('text').notNull().default(''),
    pinned: boolean('pinned').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('notes_space_id_idx').on(table.spaceId), index('notes_updated_at_idx').on(table.updatedAt)],
);

export type Note = typeof notes.$inferSelect;

// People tasks can be for: yourself (is_self) plus anyone you support, like the Chairman.
export const people = pgTable('people', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  color: text('color').notNull().default('blue'),
  isSelf: boolean('is_self').notNull().default(false),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Tasks and calendar events in one table. A task has an optional date/time and
// duration; an event has a start and end. Repeating items keep one row: a
// finished repeating task moves on to its next date.
export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind').notNull().default('task'), // task | event
    title: text('title').notNull(),
    description: text('description'),
    personId: uuid('person_id').references(() => people.id, { onDelete: 'set null' }),
    spaceId: uuid('space_id').references(() => spaces.id, { onDelete: 'set null' }),
    priority: text('priority').notNull().default('medium'), // low | medium | high
    status: text('status').notNull().default('todo'), // todo | active | done
    startAt: timestamp('start_at', { withTimezone: true }),
    endAt: timestamp('end_at', { withTimezone: true }),
    allDay: boolean('all_day').notNull().default(true),
    repeat: text('repeat').notNull().default('none'), // none | daily | weekdays | weekly | monthly
    repeatUntil: timestamp('repeat_until', { withTimezone: true }),
    remindMinutes: integer('remind_minutes'), // minutes before start; null = no reminder
    goalId: uuid('goal_id').references((): AnyPgColumn => goals.id, { onDelete: 'set null' }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('tasks_start_at_idx').on(table.startAt), index('tasks_status_idx').on(table.status)],
);

// A record of every finished task (repeating ones too), for the daily log.
export const taskCompletions = pgTable(
  'task_completions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    personId: uuid('person_id').references(() => people.id, { onDelete: 'set null' }),
    spaceId: uuid('space_id').references(() => spaces.id, { onDelete: 'set null' }),
    dueAt: timestamp('due_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('task_completions_completed_at_idx').on(table.completedAt)],
);

export type Person = typeof people.$inferSelect;
export type Task = typeof tasks.$inferSelect;

// Yearly goals. Progress comes from milestones, linked tasks and linked
// courses/books; `progress` is only used when a goal has none of those.
export const goals = pgTable(
  'goals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    year: integer('year').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    spaceId: uuid('space_id').references(() => spaces.id, { onDelete: 'set null' }),
    priority: text('priority').notNull().default('medium'), // high | medium | low
    status: text('status').notNull().default('active'), // active | achieved | dropped
    progress: integer('progress').notNull().default(0),
    targetDate: timestamp('target_date', { withTimezone: true }),
    position: integer('position').notNull().default(0),
    achievedAt: timestamp('achieved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('goals_year_idx').on(table.year)],
);

export const milestones = pgTable('milestones', {
  id: uuid('id').primaryKey().defaultRandom(),
  goalId: uuid('goal_id')
    .notNull()
    .references(() => goals.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  done: boolean('done').notNull().default(false),
  doneAt: timestamp('done_at', { withTimezone: true }),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// The daily log: a reflection and mood per day (day = YYYY-MM-DD, local time),
// plus any number of manual entries.
export const days = pgTable('days', {
  day: text('day').primaryKey(),
  reflection: text('reflection').notNull().default(''),
  mood: integer('mood'), // 1-5
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const logEntries = pgTable(
  'log_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    day: text('day').notNull(),
    text: text('text').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('log_entries_day_idx').on(table.day)],
);

export type Goal = typeof goals.$inferSelect;
export type Milestone = typeof milestones.$inferSelect;

// Emails already sent (daily digests and reminders), so a cron run that
// repeats never sends the same one twice. key is e.g. "digest:2026-12-14".
export const mailLog = pgTable('mail_log', {
  key: text('key').primaryKey(),
  sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
});

// Expenses: every amount spent, on a day, in a category, optionally for someone.
export const expenseCategories = pgTable('expense_categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  color: text('color').notNull().default('gray'), // a chart colour slot
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const expenses = pgTable(
  'expenses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    item: text('item').notNull(),
    amount: numeric('amount', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    currency: text('currency').notNull().default('NGN'),
    categoryId: uuid('category_id').references(() => expenseCategories.id, { onDelete: 'set null' }),
    personId: uuid('person_id').references(() => people.id, { onDelete: 'set null' }), // who it was spent on
    day: text('day').notNull(), // YYYY-MM-DD
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('expenses_day_idx').on(table.day)],
);

export type Expense = typeof expenses.$inferSelect;

// Ventures: Franklyn Group and the companies and products under it.
export const ventures = pgTable('ventures', {
  id: uuid('id').primaryKey().defaultRandom(),
  parentId: uuid('parent_id').references((): AnyPgColumn => ventures.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  nameTbd: boolean('name_tbd').notNull().default(false), // the name is a working title
  kind: text('kind').notNull().default('company'), // group | company | product | brand
  tagline: text('tagline'),
  description: text('description'),
  status: text('status').notNull().default('idea'), // idea | planning | building | launched
  color: text('color').notNull().default('blue'),
  icon: text('icon').notNull().default('building'),
  services: jsonb('services').$type<string[]>().notNull().default([]),
  spaceId: uuid('space_id').references(() => spaces.id, { onDelete: 'set null' }),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Venture = typeof ventures.$inferSelect;

// OAuth for the Claude connector (MCP). Apps register themselves, the owner
// approves them on the website, and they get tokens. Only hashes are stored.
export const oauthClients = pgTable('oauth_clients', {
  id: text('id').primaryKey(), // client_id
  name: text('name').notNull(),
  redirectUris: jsonb('redirect_uris').$type<string[]>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const oauthCodes = pgTable('oauth_codes', {
  codeHash: text('code_hash').primaryKey(),
  clientId: text('client_id')
    .notNull()
    .references(() => oauthClients.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  redirectUri: text('redirect_uri').notNull(),
  codeChallenge: text('code_challenge').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const oauthTokens = pgTable(
  'oauth_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: text('client_id')
      .notNull()
      .references(() => oauthClients.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessHash: text('access_hash').notNull().unique(),
    refreshHash: text('refresh_hash').notNull().unique(),
    accessExpiresAt: timestamp('access_expires_at', { withTimezone: true }).notNull(),
    refreshExpiresAt: timestamp('refresh_expires_at', { withTimezone: true }).notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('oauth_tokens_client_idx').on(table.clientId)],
);

// Opportunities: events, scholarships, grants, pitches, fellowships and
// hackathons to apply for or attend. Dates are YYYY-MM-DD; any may be unknown.
export const opportunities = pgTable(
  'opportunities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code'), // e.g. "S14" from a research sheet
    category: text('category').notNull().default('Other'),
    name: text('name').notNull(),
    type: text('type'),
    organiser: text('organiser'),
    location: text('location'),
    startDate: text('start_date'),
    endDate: text('end_date'),
    deadline: text('deadline'),
    dateStatus: text('date_status').notNull().default('expected'), // confirmed | expected | tbc | rolling
    description: text('description'),
    benefit: text('benefit'),
    cost: text('cost'),
    eligibility: text('eligibility'),
    students: text('students'), // can students apply? e.g. "Yes", "No", "Check"
    graduates: text('graduates'), // can graduates / NYSC apply?
    region: text('region'), // Nigeria / Niger Delta specific?
    fit: text('fit').notNull().default('medium'), // very_high | high | medium | low
    fitNote: text('fit_note'),
    projectIdeas: text('project_ideas'),
    nextAction: text('next_action'),
    link: text('link'),
    status: text('status').notNull().default('not_started'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('opportunities_start_idx').on(table.startDate), index('opportunities_deadline_idx').on(table.deadline)],
);

export type Opportunity = typeof opportunities.$inferSelect;
