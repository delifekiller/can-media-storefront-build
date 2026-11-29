import { betterAuth } from 'better-auth'
import { pool } from '@/lib/db'

const resendDomain = process.env.RESEND_EMAIL_DOMAIN
const senderAddress = resendDomain
  ? resendDomain.includes('@') ? resendDomain : `CAN MEDIA <no-reply@${resendDomain}>`
  : null

async function sendVerificationEmail(to: string, url: string) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey || !senderAddress) throw new Error('Email verification sender is not configured')

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: senderAddress,
      to: [to],
      subject: 'CAN MEDIA e-posta adresini doğrula',
      text: `Hesabını doğrulamak için şu bağlantıyı aç: ${url}`,
    }),
    cache: 'no-store',
  })

  if (!response.ok) throw new Error(`Verification email delivery failed (${response.status})`)
}

const authBaseURL =
  process.env.VERCEL_ENV === 'production'
    ? 'https://www.canmediashop.com'
    : process.env.BETTER_AUTH_URL ??
      (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : process.env.VERCEL_URL
            ? `https://${process.env.VERCEL_URL}`
            : process.env.V0_RUNTIME_URL ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : 'https://www.canmediashop.com'))

export const auth = betterAuth({
  database: pool,
  baseURL: authBaseURL,
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, url)
    },
  },
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID.trim(),
            clientSecret: process.env.GOOGLE_CLIENT_SECRET.trim(),
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      username: {
        type: 'string',
        required: false,
        input: true,
      },
    },
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          'https://www.canmediashop.com',
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
