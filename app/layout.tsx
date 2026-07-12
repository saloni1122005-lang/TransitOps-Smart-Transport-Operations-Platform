import type { Metadata } from 'next'
import './globals.css'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: 'TransitOps — Smart Fleet Management',
  description: 'Enterprise-grade transport operations platform for logistics companies. Manage vehicles, drivers, trips, maintenance, and analytics in one place.',
  keywords: ['fleet management', 'transport operations', 'logistics', 'vehicle tracking', 'driver management'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
