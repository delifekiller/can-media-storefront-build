import type { Metadata } from 'next'
import { AuthForm } from '@/components/auth-form'

export const metadata: Metadata = { title: 'Hesap Oluştur — CAN MEDIA' }

type SignUpPageProps = {
  searchParams: Promise<{ callbackURL?: string }>
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const { callbackURL } = await searchParams
  const safeCallbackURL = callbackURL?.startsWith('/') && !callbackURL.startsWith('//') && !callbackURL.includes('\\')
    ? callbackURL
    : '/bakiye-yukle'

  return <AuthForm mode="sign-up" callbackURL={safeCallbackURL} />
}
