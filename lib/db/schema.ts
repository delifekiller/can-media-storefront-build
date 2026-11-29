import { boolean, check, integer, jsonb, numeric, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const users = pgTable('user', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  balance: numeric('balance', { precision: 12, scale: 2, mode: 'number' }),
  emailVerified: boolean('emailVerified').notNull().default(false),
  name: text('name').notNull(),
  username: text('username'),
})

export const apiRateLimits = pgTable('api_rate_limits', {
  bucketKey: text('bucket_key').primaryKey(),
  count: integer('count').notNull(),
  windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
})

export const paymentTransactions = pgTable('payment_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  shopierOrderId: text('shopier_order_id').notNull().unique(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  buyerEmail: text('buyer_email').notNull(),
  orderNote: text('order_note').notNull().default(''),
  amount: numeric('amount', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  status: text('status').notNull(),
  rawPayload: jsonb('raw_payload').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check('payment_transactions_amount_positive', sql`${table.amount} > 0`),
  check('payment_transactions_status_valid', sql`${table.status} IN ('completed', 'unmatched_pending')`),
])
