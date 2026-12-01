import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/login-form'
import { createClient, getUserId } from '@/lib/supabase/server'

export const metadata: Metadata = { title: '로그인' }

export default async function Login({
  searchParams,
}: { searchParams: Promise<{ error?: string }> }) {
  if (await getUserId(await createClient())) redirect('/my')
  const { error } = await searchParams
  return (
    <>
      <h1>로그인</h1>
      <p>비밀번호 없이 이메일로 받은 링크로 로그인합니다. 처음이면 계정이 새로 만들어집니다.</p>
      {error && (
        <p className="error" role="alert">
          링크가 만료되었거나 다른 브라우저에서 열렸습니다. 링크를 다시 받아주세요.
        </p>
      )}
      <LoginForm />
    </>
  )
}
