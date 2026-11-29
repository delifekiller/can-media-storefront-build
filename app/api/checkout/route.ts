import { and, eq, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { storeOrders, users, type StoreOrderLine } from '@/lib/db/schema'
import { products } from '@/lib/products'
import { readLimitedBody, RequestBodyTooLargeError } from '@/lib/read-limited-body'

export const runtime = 'nodejs'
const MAX_BODY_BYTES = 4_000
const MAX_LINES = 8
const MAX_QUANTITY_PER_PRODUCT = 10
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

class InsufficientBalanceError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'İstek kaynağı geçersiz.' }, { status: 403 })
  }

  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) return NextResponse.json({ error: 'Satın almak için giriş yapmalısın.' }, { status: 401 })
  if (!session.user.emailVerified) {
    return NextResponse.json({ error: 'E-posta adresini doğruladıktan sonra satın alabilirsin.' }, { status: 403 })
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

  if (!isRecord(body) || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > MAX_LINES) {
    return NextResponse.json({ error: 'Sepet bilgisi geçersiz.' }, { status: 400 })
  }
  if (typeof body.clientRequestId !== 'string' || !UUID_PATTERN.test(body.clientRequestId)) {
    return NextResponse.json({ error: 'Satın alma isteği geçersiz.' }, { status: 400 })
  }

  const quantities = new Map<string, number>()
  for (const item of body.items) {
    if (!isRecord(item) || typeof item.id !== 'string' || !/^[a-z0-9-]{1,80}$/.test(item.id)) {
      return NextResponse.json({ error: 'Sepette geçersiz ürün var.' }, { status: 400 })
    }
    if (!Number.isInteger(item.quantity) || Number(item.quantity) < 1 || Number(item.quantity) > MAX_QUANTITY_PER_PRODUCT) {
      return NextResponse.json({ error: 'Ürün miktarı geçersiz.' }, { status: 400 })
    }
    const quantity = (quantities.get(item.id) ?? 0) + Number(item.quantity)
    if (quantity > MAX_QUANTITY_PER_PRODUCT) {
      return NextResponse.json({ error: 'Bir üründen en fazla 10 adet alınabilir.' }, { status: 400 })
    }
    quantities.set(item.id, quantity)
  }

  const productById = new Map(products.map((product) => [product.id, product]))
  const orderLines: StoreOrderLine[] = []
  for (const [id, quantity] of quantities) {
    const product = productById.get(id)
    if (!product) return NextResponse.json({ error: 'Sepette bulunmayan bir ürün var.' }, { status: 400 })
    orderLines.push({ id: product.id, title: product.title, quantity, unitPrice: product.price })
  }

  const total = orderLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
  if (!Number.isSafeInteger(total) || total <= 0) {
    return NextResponse.json({ error: 'Sipariş tutarı geçersiz.' }, { status: 400 })
  }

  try {
    const result = await db.transaction(async (transaction) => {
      const [created] = await transaction
        .insert(storeOrders)
        .values({
          userId: session.user.id,
          clientRequestId: body.clientRequestId as string,
          items: orderLines,
          amount: total,
          status: 'completed',
        })
        .onConflictDoNothing({ target: [storeOrders.userId, storeOrders.clientRequestId] })
        .returning({ id: storeOrders.id })

      if (!created) {
        const [previousOrder] = await transaction
          .select({ id: storeOrders.id, amount: storeOrders.amount })
          .from(storeOrders)
          .where(and(eq(storeOrders.userId, session.user.id), eq(storeOrders.clientRequestId, body.clientRequestId as string)))
          .limit(1)
        const [currentUser] = await transaction
          .select({ balance: users.balance })
          .from(users)
          .where(eq(users.id, session.user.id))
          .limit(1)
        if (!previousOrder || !currentUser) throw new Error('Unable to resolve idempotent checkout')
        return { orderId: previousOrder.id, amount: Number(previousOrder.amount), balance: Number(currentUser.balance ?? 0) }
      }

      const [wallet] = await transaction
        .update(users)
        .set({ balance: sql`${users.balance} - ${total}::numeric` })
        .where(and(eq(users.id, session.user.id), sql`${users.balance} >= ${total}::numeric`))
        .returning({ balance: users.balance })

      if (!wallet) throw new InsufficientBalanceError()
      return { orderId: created.id, amount: total, balance: Number(wallet.balance ?? 0) }
    })

    return NextResponse.json({ ...result, status: 'completed' })
  } catch (error) {
    if (error instanceof InsufficientBalanceError) {
      return NextResponse.json({
        error: 'INSUFFICIENT_BALANCE',
        message: 'Bakiyen bu siparişi tamamlamak için yetersiz.',
        requiredAmount: total,
      }, { status: 402 })
    }
    console.error('[CAN MEDIA checkout] Purchase failed:', error)
    return NextResponse.json({ error: 'Satın alma tamamlanamadı. Lütfen tekrar deneyin.' }, { status: 500 })
  }
}
