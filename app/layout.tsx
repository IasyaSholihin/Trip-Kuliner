import type { Metadata, Viewport } from 'next'
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { PwaRegister } from '@/components/pwa-register'

const display = Fraunces({ subsets: ['latin'], variable: '--font-display', display: 'swap' })
const body = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Kenangan', template: '%s | Kenangan' },
  description: 'Simpan momen dan kenangan bersama pasangan, secara real-time.',
  manifest: '/manifest.json',
  applicationName: 'Kenangan',
  appleWebApp: { capable: true, title: 'Kenangan', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#0D0D0D',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh bg-bg font-sans">
        {children}
        <PwaRegister />
      </body>
    </html>
  )
}
