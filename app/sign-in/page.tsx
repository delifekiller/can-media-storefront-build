import type { Metadata } from 'next'
import { AuthForm } from '@/components/auth-form'

export const metadata: Metadata = { title: 'Giriş Yap — CAN MEDIA' }

type SignInPageProps = {
  searchParams: Promise<{ callbackURL?: string }>
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { callbackURL } = await searchParams
  const safeCallbackURL = callbackURL?.startsWith('/') && !callbackURL.startsWith('//') && !callbackURL.includes('\\')
    ? callbackURL
    : '/bakiye-yukle'

  return <AuthForm mode="sign-in" callbackURL={safeCallbackURL} />
}
