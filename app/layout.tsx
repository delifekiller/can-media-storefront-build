import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import './account.css'

export const metadata: Metadata = {
  title: 'CAN MEDIA — Dijital Oyun Marketi',
  description: 'CAN MEDIA ile oyun deneyimini bir üst seviyeye taşı. Dijital ürünler, hızlı teslimat, güvenli alışveriş ve yapay zekâ destekli mağaza asistanı.',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
  openGraph: { title: 'CAN MEDIA — Dijital Oyun Marketi', description: 'Oyun keyfini bir üst seviyeye taşıyan dijital ürünler.' },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#09090d',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="tr">
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
