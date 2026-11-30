import { bigint, boolean, check, index, integer, jsonb, numeric, pgTable, text, timestamp, uuid, uniqueIndex } from 'drizzle-orm/pg-core'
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

export const smsOrders = pgTable('sms_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  clientRequestId: text('client_request_id').notNull(),
  provider: text('provider').notNull().default('turonay'),
  service: text('service').notNull(),
  country: text('country').notNull(),
  providerOrderId: text('provider_order_id'),
  phone: text('phone'),
  status: text('status').notNull().default('PROVISIONING'),
  chargedAmountTry: numeric('charged_amount_try', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  providerCostTry: numeric('provider_cost_try', { precision: 12, scale: 2, mode: 'number' }),
  code: text('code'),
  smsText: text('sms_text'),
  codeReceivedAt: timestamp('code_received_at', { withTimezone: true }),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  refundedAt: timestamp('refunded_at', { withTimezone: true }),
  lastCheckedAt: timestamp('last_checked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex('sms_orders_user_req_uq').on(t.userId, t.clientRequestId),
  index('sms_orders_status_exp_idx').on(t.status, t.expiresAt),
  index('sms_orders_provider_id_idx').on(t.provider, t.providerOrderId),
  check('sms_orders_amount_positive', sql`${t.chargedAmountTry} > 0`),
])

export const smsLedger = pgTable('sms_ledger', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull(),
  orderId: uuid('order_id').notNull().references(() => smsOrders.id, { onDelete: 'restrict' }),
  type: text('type').notNull(), // SMS_CHARGE | SMS_REFUND
  amountTry: numeric('amount_try', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex('sms_ledger_order_type_uq').on(t.orderId, t.type), // çifte kesim / çifte iade engeli
])
