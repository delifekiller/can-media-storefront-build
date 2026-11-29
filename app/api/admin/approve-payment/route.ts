import { and, eq, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { paymentTransactions, users } from '@/lib/db/schema'
import { isAdminUser } from '@/lib/admin-auth'
import { readLimitedBody, RequestBodyTooLargeError } from '@/lib/read-limited-body'

export const runtime = 'nodejs'
const MAX_BODY_BYTES = 2_000

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) return NextResponse.json({ error: 'Giriş yapmanız gerekiyor.' }, { status: 401 })
  if (!isAdminUser(session.user)) return NextResponse.json({ error: 'Bu işlem için yetkiniz yok.' }, { status: 403 })

  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'İstek kaynağı geçersiz.' }, { status: 403 })
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'İstek boyutu sınırı aşıldı.' }, { status: 413 })
  }

  let body: unknown
  try {
    const rawBody = await readLimitedBody(request, MAX_BODY_BYTES)
    body = JSON.parse(rawBody.toString('utf8'))
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return NextResponse.json({ error: 'İstek boyutu sınırı aşıldı.' }, { status: 413 })
    }
    return NextResponse.json({ error: 'Geçerli bir istek gönderin.' }, { status: 400 })
  }

  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Ödeme bilgisi eksik.' }, { status: 400 })
  const paymentId = 'paymentId' in body && typeof body.paymentId === 'string' ? body.paymentId : ''
  const email = 'email' in body && typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(paymentId)) {
    return NextResponse.json({ error: 'Ödeme kimliği geçersiz.' }, { status: 400 })
  }
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Hedef e-posta adresi geçersiz.' }, { status: 400 })
  }

  let result: 'approved' | 'payment-not-found' | 'user-not-found' = 'payment-not-found'
  try {
    await db.transaction(async (transaction) => {
      const [payment] = await transaction
        .select({ id: paymentTransactions.id, amount: paymentTransactions.amount })
        .from(paymentTransactions)
        .where(and(eq(paymentTransactions.id, paymentId), eq(paymentTransactions.status, 'unmatched_pending')))
        .for('update')
        .limit(1)

      if (!payment) return

      const matchedUsers = await transaction
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.emailVerified, true), sql`lower(${users.email}) = ${email}`))
        .limit(2)

      if (matchedUsers.length !== 1) {
        result = 'user-not-found'
        return
      }

      const userId = matchedUsers[0].id
      await transaction
        .update(users)
        .set({ balance: sql`COALESCE(${users.balance}, 0) + ${payment.amount}::numeric` })
        .where(eq(users.id, userId))

      await transaction
        .update(paymentTransactions)
        .set({ userId, status: 'completed' })
        .where(and(eq(paymentTransactions.id, payment.id), eq(paymentTransactions.status, 'unmatched_pending')))

      result = 'approved'
    })
  } catch (error) {
    console.error('[CAN MEDIA admin] Payment approval failed:', error)
    return NextResponse.json({ error: 'Ödeme onaylanamadı. Lütfen tekrar deneyin.' }, { status: 500 })
  }

  if (result === 'payment-not-found') return NextResponse.json({ error: 'Bekleyen ödeme bulunamadı veya zaten işlendi.' }, { status: 404 })
  if (result === 'user-not-found') return NextResponse.json({ error: 'Doğrulanmış e-posta adresine sahip tek bir kullanıcı bulunamadı.' }, { status: 404 })
  return NextResponse.json({ success: true })
}
