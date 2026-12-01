import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PenNameForm } from '@/components/forms'
import { PoemList } from '@/components/poem-list'
import { formatDate } from '@/lib/format'
import { createClient, getUserId } from '@/lib/supabase/server'

export const metadata: Metadata = { title: '내 시' }

export default async function MyPage() {
  const supabase = await createClient()
  const userId = await getUserId(supabase)
  if (!userId) redirect('/login')

  const [poems, profile] = await Promise.all([
    supabase.from('poems').select('id, title, is_public, created_at')
      .eq('author_id', userId).order('created_at', { ascending: false }),
    supabase.from('profiles').select('pen_name').eq('id', userId).single(),
  ])
  if (poems.error || profile.error) throw new Error('Could not load your page')

  return (
    <>
      <h1>내 시</h1>
      <PoemList
        empty="아직 올린 시가 없습니다."
        poems={poems.data.map((poem) => ({
          id: poem.id,
          title: poem.title,
          note: `${poem.is_public ? '공개' : '비공개'} · ${formatDate(poem.created_at)}`,
        }))}
      />
      <h2>필명</h2>
      <PenNameForm penName={profile.data.pen_name} />
    </>
  )
}
