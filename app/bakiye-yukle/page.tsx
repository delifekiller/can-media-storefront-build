import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { and, count, desc, eq, sql } from 'drizzle-orm'
import { BalanceDashboard } from '@/components/balance-dashboard'
import { auth } from '@/lib/auth'
import { isAdminUser } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { paymentTransactions, users } from '@/lib/db/schema'

export const metadata: Metadata = {
  title: 'Bakiyem — CAN MEDIA',
  description: 'CAN MEDIA bakiye yüklemelerini ve işlem geçmişini görüntüle.',
}

export default async function BalancePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in?callbackURL=%2Fbakiye-yukle')
  if (!session.user.emailVerified) redirect('/sign-in?callbackURL=%2Fbakiye-yukle')

  const [account] = await db
    .select({ id: users.id, email: users.email, name: users.name, username: users.username, balance: users.balance })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1)

  const accountEmail = account?.email
  if (!account || !accountEmail) redirect('/sign-in?callbackURL=%2Fbakiye-yukle')

  const transactions = await db
    .select({
      id: paymentTransactions.id,
      shopierOrderId: paymentTransactions.shopierOrderId,
      amount: paymentTransactions.amount,
      status: paymentTransactions.status,
      createdAt: paymentTransactions.createdAt,
    })
    .from(paymentTransactions)
    .where(eq(paymentTransactions.userId, session.user.id))
    .orderBy(desc(paymentTransactions.createdAt))
    .limit(50)

  const [loyaltyStats] = await db
    .select({
      experiencePoints: sql<number>`COALESCE(FLOOR(SUM(${paymentTransactions.amount})), 0)::int`,
      completedPayments: count(paymentTransactions.id),
    })
    .from(paymentTransactions)
    .where(and(eq(paymentTransactions.userId, session.user.id), eq(paymentTransactions.status, 'completed')))

  return <BalanceDashboard
    account={{ ...account, email: accountEmail }}
    transactions={transactions}
    loyalty={{ experiencePoints: loyaltyStats?.experiencePoints ?? 0, completedPayments: loyaltyStats?.completedPayments ?? 0 }}
    isAdmin={isAdminUser(session.user)}
  />
}
