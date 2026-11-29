'use client'

import { FormEvent, KeyboardEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

type AuthMode = 'sign-in' | 'sign-up'

type AuthFormProps = {
  mode: AuthMode
  callbackURL: string
}

export function AuthForm({ mode, callbackURL }: AuthFormProps) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [verificationNotice, setVerificationNotice] = useState(false)
  const isSignUp = mode === 'sign-up'

  async function handleGoogleSignIn() {
    setBusy(true)
    setErrorMessage('')

    try {
      const result = await authClient.signIn.social({ provider: 'google', callbackURL })
      if (result.error) throw new Error('Google ile giriş başlatılamadı. Lütfen tekrar deneyin.')
    } catch {
      setErrorMessage('Google ile giriş başlatılamadı. Lütfen tekrar deneyin.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setErrorMessage('')
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim().toLowerCase()
    const password = String(formData.get('password') ?? '')

    try {
      if (isSignUp) {
        const result = await authClient.signUp.email({
          email,
          password,
          name: String(formData.get('name') ?? '').trim(),
          username: String(formData.get('username') ?? '').trim().toLowerCase(),
          callbackURL,
        })
        if (result.error) throw new Error('Kayıt tamamlanamadı. Bilgileri kontrol edip yeniden deneyin.')
        setVerificationNotice(true)
        return
      }

      const result = await authClient.signIn.email({ email, password, callbackURL })
      if (result.error) throw new Error('Giriş başarısız. Bilgileri kontrol edin ve e-posta doğrulamasını tamamlayın.')
      router.replace(callbackURL)
      router.refresh()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'İşlem tamamlanamadı. Lütfen yeniden deneyin.')
    } finally {
      setBusy(false)
    }
  }

  function guardImeEnter(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
      event.preventDefault()
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-glow" aria-hidden="true" />
      <Link href="/" className="auth-back"><ArrowLeft size={16} /> Mağazaya dön</Link>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-mark" aria-hidden="true">CM</div>
        <div className="auth-eyebrow"><ShieldCheck size={14} /> CAN MEDIA HESABI</div>
        <h1 id="auth-title">{isSignUp ? 'Hesabını oluştur.' : 'Tekrar hoş geldin.'}</h1>
        <p className="auth-intro">{isSignUp ? 'Bakiyeni ve sipariş geçmişini tek yerden yönet.' : 'Bakiyene ve yükleme geçmişine güvenle eriş.'}</p>

        {verificationNotice ? (
          <div className="auth-notice" role="status">
            <strong>E-posta doğrulaması gerekiyor</strong>
            <p>Gelen kutunu kontrol et ve CAN MEDIA doğrulama bağlantısını aç. Doğrulama tamamlandıktan sonra giriş yapabilirsin.</p>
            <Link href={`/sign-in?callbackURL=${encodeURIComponent(callbackURL)}`} className="button-primary">Giriş sayfasına dön</Link>
          </div>
        ) : (
          <>
          <button className="auth-google-button" type="button" onClick={handleGoogleSignIn} disabled={busy}>
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" />
            Google ile {isSignUp ? 'hesap oluştur' : 'giriş yap'}
          </button>
          <div className="auth-divider" aria-hidden="true">veya e-posta ile</div>
          <form className="auth-form" onSubmit={handleSubmit} onKeyDown={guardImeEnter}>
            {isSignUp && <>
              <label htmlFor="account-name">Ad soyad</label>
              <input id="account-name" name="name" autoComplete="name" required maxLength={80} />
              <label htmlFor="account-username">Kullanıcı adı</label>
              <input id="account-username" name="username" autoComplete="username" required minLength={3} maxLength={32} pattern="[A-Za-z0-9_.-]+" aria-describedby="username-hint" />
              <span id="username-hint" className="auth-hint">3–32 karakter; harf, rakam, nokta, tire veya alt çizgi.</span>
            </>}
            <label htmlFor="account-email">E-posta adresi</label>
            <input id="account-email" name="email" type="email" autoComplete="email" required maxLength={320} />
            <label htmlFor="account-password">Şifre</label>
            <input id="account-password" name="password" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} required minLength={8} maxLength={128} />
            {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}
            <button className="button-primary auth-submit" type="submit" disabled={busy}>
              {busy ? 'İşleniyor…' : isSignUp ? 'Hesap oluştur' : 'Giriş yap'}
            </button>
          </form>
          </>
        )}

        {!verificationNotice && <p className="auth-switch">
          {isSignUp ? 'Zaten hesabın var mı?' : 'Henüz hesabın yok mu?'}{' '}
          <Link href={`${isSignUp ? '/sign-in' : '/sign-up'}?callbackURL=${encodeURIComponent(callbackURL)}`}>
            {isSignUp ? 'Giriş yap' : 'Hesap oluştur'}
          </Link>
        </p>}
        <p className="auth-security"><ShieldCheck size={13} /> SMS doğrulaması gerekmez. E-posta doğrulaması ve güvenli oturum koruması etkindir.</p>
      </section>
    </main>
  )
}
