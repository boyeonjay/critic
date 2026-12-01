import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PoemForm } from '@/components/forms'
import { USER_DAILY_LIMIT } from '@/lib/critique'
import { createClient, getUserId } from '@/lib/supabase/server'

export const metadata: Metadata = { title: '시 올리기' }

export default async function NewPoem() {
  if (!(await getUserId(await createClient()))) redirect('/login')
  return (
    <>
      <h1>시 올리기</h1>
      <p className="muted">AI 비평은 하루 {USER_DAILY_LIMIT}번까지 받을 수 있습니다.</p>
      <PoemForm />
    </>
  )
}
