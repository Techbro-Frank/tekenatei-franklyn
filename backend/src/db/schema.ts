import { boolean, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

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
