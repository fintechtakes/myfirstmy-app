import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Electrician Help - Virtual Electrical Support',
  description: 'Get help with your electrical problems. Upload photos and schedule a consultation.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 antialiased">{children}</body>
    </html>
  )
}

