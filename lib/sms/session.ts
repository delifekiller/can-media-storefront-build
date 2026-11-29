import { headers } from 'next/headers'
// ⚠️ better-auth örneğin projede nerede/nasıl export edildiğine göre bu satırı düzelt.
// Genelde: lib/auth.ts içinde `export const auth = betterAuth({...})`
import { auth } from '@/lib/auth'

export async function getSessionUser(): Promise<{ id: string } | null> {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user ? { id: session.user.id } : null
}
