import type { Metadata } from 'next'
import { Gowun_Batang } from 'next/font/google'
import Link from 'next/link'
import { createClient, getUserId } from '@/lib/supabase/server'
import './globals.css'

const batang = Gowun_Batang({
  weight: ['400', '700'], preload: false, display: 'swap', variable: '--font-batang',
})

export const metadata: Metadata = {
  title: { default: '시 비평', template: '%s | 시 비평' },
  description: '시를 올리면 AI와 다른 독자가 비평해 드립니다.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const userId = await getUserId(await createClient())
  return (
    <html lang="ko" className={batang.variable}>
      <body>
        <header className="site-header">
          <Link href="/" className="brand">시 비평</Link>
          <nav>
            {userId ? (
              <>
                <Link href="/new">시 올리기</Link>
                <Link href="/my">내 시</Link>
                <form action="/auth/signout" method="post">
                  <button className="link">로그아웃</button>
                </form>
              </>
            ) : (
              <Link href="/login">로그인</Link>
            )}
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  )
}
