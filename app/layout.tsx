import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Telecom Call Simulator',
  description: 'A simulation-only application for academic and demo purposes',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

