import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { paymentTransactions, users } from '@/lib/db/schema'
import { isBalancePackageAmount } from '@/lib/balance-packages'
import { readLimitedBody, RequestBodyTooLargeError } from '@/lib/read-limited-body'

export const runtime = 'nodejs'
export const maxDuration = 10
const MAX_BODY_BYTES = 16_000
const MAX_PAYMENT_AMOUNT = 1_000_000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asNonEmptyString(value: unknown, maxLength: number) {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength ? value : null
}

function verifySignature(res: string, receivedHash: string, username: string, password: string) {
  if (!/^[a-f\d]{64}$/i.test(receivedHash)) return false
  const expected = createHmac('sha256', password).update(`${res}${username}`, 'utf8').digest()
  const received = Buffer.from(receivedHash, 'hex')
  return received.length === expected.length && timingSafeEqual(expected, received)
}

function parseAmount(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const amountText = String(value)
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(amountText)) return null
  const amount = Number(amountText)
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_PAYMENT_AMOUNT) return null
  return amount.toFixed(2)
}

function isSuccessfulPayment(value: unknown) {
  return ['1', 'success', 'paid', 'completed'].includes(String(value ?? '').trim().toLowerCase())
}

function getFormValue(form: FormData, key: string) {
  const values = form.getAll(key)
  return values.length === 1 && typeof values[0] === 'string' ? values[0] : null
}

export async function POST(request: Request) {
  const username = process.env.SHOPIER_OSB_USER
  const password = process.env.SHOPIER_OSB_PASS
  if (!username || !password || !process.env.DATABASE_URL) {
    return new Response('service unavailable', { status: 503 })
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return new Response('payload too large', { status: 413 })
  }

  let bodyBuffer: Buffer
  try {
    bodyBuffer = await readLimitedBody(request, MAX_BODY_BYTES)
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) return new Response('payload too large', { status: 413 })
    return new Response('invalid request', { status: 400 })
  }

  const mediaType = request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase()
  let encodedPayload: string | null = null
  let receivedHash: string | null = null
  try {
    if (mediaType === 'application/json') {
      const body: unknown = JSON.parse(bodyBuffer.toString('utf8'))
      if (!isRecord(body)) return new Response('invalid payload', { status: 400 })
      encodedPayload = asNonEmptyString(body.res, MAX_BODY_BYTES)
      receivedHash = asNonEmptyString(body.hash, 128)
    } else if (mediaType === 'application/x-www-form-urlencoded') {
      const form = new URLSearchParams(bodyBuffer.toString('utf8'))
      const resValues = form.getAll('res')
      const hashValues = form.getAll('hash')
      encodedPayload = resValues.length === 1 ? resValues[0] : null
      receivedHash = hashValues.length === 1 ? hashValues[0] : null
    } else if (mediaType === 'multipart/form-data') {
      const form = await new Response(bodyBuffer, { headers: { 'content-type': request.headers.get('content-type') ?? '' } }).formData()
      encodedPayload = getFormValue(form, 'res')
      receivedHash = getFormValue(form, 'hash')
    } else {
      return new Response('unsupported media type', { status: 415 })
    }
  } catch {
    return new Response('invalid payload', { status: 400 })
  }

  if (!encodedPayload || !receivedHash || !verifySignature(encodedPayload, receivedHash, username, password)) {
    return new Response('unauthorized', { status: 401 })
  }

  if (!/^[A-Za-z\d+/]+={0,2}$/.test(encodedPayload)) {
    return new Response('invalid payload', { status: 400 })
  }

  let payload: unknown
  try {
    const decoded = Buffer.from(encodedPayload, 'base64')
    if (decoded.toString('base64').replace(/=+$/, '') !== encodedPayload.replace(/=+$/, '')) {
      return new Response('invalid payload', { status: 400 })
    }
    payload = JSON.parse(decoded.toString('utf8'))
  } catch {
    return new Response('invalid payload', { status: 400 })
  }

  if (!isRecord(payload)) return new Response('invalid payload', { status: 400 })
  const orderIdValue = payload.orderid
  const orderId = typeof orderIdValue === 'string' || typeof orderIdValue === 'number'
    ? asNonEmptyString(String(orderIdValue), 200)
    : null
  const buyerEmail = asNonEmptyString(payload.email, 320)?.trim().toLowerCase() ?? null
  const amount = parseAmount(payload.price ?? payload.amount)
  const noteValue = payload.note ?? payload.order_note ?? payload.orderNote
  const orderNote = typeof noteValue === 'string' ? noteValue.slice(0, 2_000).trim() : ''
  if (!isSuccessfulPayment(payload.status)) return new Response('payment not successful', { status: 400 })
  if (!orderId || !buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail) || !amount || !isBalancePackageAmount(amount)) {
    return new Response('invalid payload', { status: 400 })
  }
  const noteIdentifier = orderNote
    .replace(/^(?:email|e-posta|username|kullanıcı adı)\s*[:=]\s*/i, '')
    .replace(/^@/, '')
    .trim()
  const normalizedNoteIdentifier = noteIdentifier.toLowerCase()

  try {
    await db.transaction(async (transaction) => {
      let matchedUsers = await transaction
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.emailVerified, true), sql`lower(${users.email}) = ${buyerEmail}`))
        .limit(2)

      if (matchedUsers.length !== 1 && normalizedNoteIdentifier) {
        matchedUsers = await transaction
          .select({ id: users.id })
          .from(users)
          .where(and(
            eq(users.emailVerified, true),
            or(
              sql`lower(${users.email}) = ${normalizedNoteIdentifier}`,
              sql`lower(${users.username}) = ${normalizedNoteIdentifier}`,
            ),
          ))
          .limit(2)
      }

      const userId = matchedUsers.length === 1 ? matchedUsers[0].id : null
      const status = userId ? 'completed' : 'unmatched_pending'
      const inserted = await transaction
        .insert(paymentTransactions)
        .values({
          shopierOrderId: orderId,
          userId,
          buyerEmail,
          orderNote,
          amount: Number(amount),
          status,
          rawPayload: payload,
        })
        .onConflictDoNothing({ target: paymentTransactions.shopierOrderId })
        .returning({ id: paymentTransactions.id })

      if (inserted.length && userId) {
        await transaction
          .update(users)
          .set({ balance: sql`COALESCE(${users.balance}, 0) + ${amount}::numeric` })
          .where(and(eq(users.id, userId), eq(users.emailVerified, true)))
      }
    })
  } catch (error) {
    console.error('[Shopier OSB] Failed to record verified order:', error)
    return new Response('processing failed', { status: 500 })
  }

  return new Response('success', { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
