'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

export function SignOutButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function signOut() {
    setBusy(true)
    await authClient.signOut()
    router.replace('/sign-in')
    router.refresh()
  }

  return <button type="button" className="account-quiet-button" onClick={signOut} disabled={busy}><LogOut size={15} />{busy ? 'Çıkış yapılıyor…' : 'Çıkış yap'}</button>
}
