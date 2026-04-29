import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import Sidebar from '@/components/Sidebar'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'AI 数字员工 - 你的专属写作搭档',
  description: '越用越懂你，能学习你的风格，帮你持续输出高质量内容',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="h-full flex">
        <Sidebar />
        <main className="flex-1 md:ml-64 min-h-screen bg-gray-50">
          <div className="p-4 md:p-8 pt-16 md:pt-8">
            {children}
          </div>
        </main>
      </body>
    </html>
  )
}
