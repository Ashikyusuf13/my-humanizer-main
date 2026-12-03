import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'My Humanizer — Natural AI Text Humanizer',
  description:
    'Transform robotic or AI-generated writing into natural, authentic human prose powered by Google Gemini.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
        {children}
      </body>
    </html>
  )
}
