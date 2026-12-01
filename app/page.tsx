import Link from 'next/link'
import { PoemList } from '@/components/poem-list'
import { formatDate } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function Home() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('poems')
    .select('id, title, created_at, profiles!poems_author_id_fkey(pen_name)')
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .limit(30)
    .overrideTypes<
      { id: string; title: string; created_at: string; profiles: { pen_name: string } }[],
      { merge: false }
    >()
  if (error) throw new Error(`Could not load poems: ${error.code}`)

  return (
    <>
      <h1>당신의 시를 꼼꼼히 읽어드립니다</h1>
      <p>
        시를 올리면 AI가 구절을 짚어가며 비평합니다. 시를 공개하면 다른 독자의 비평도
        받을 수 있습니다. 공개하지 않은 시는 다른 이용자에게 보이지 않습니다.
      </p>
      <div className="actions"><Link href="/new" className="button">시 올리기</Link></div>
      <h2>공개된 시</h2>
      <PoemList
        empty="아직 공개된 시가 없습니다."
        poems={data.map((poem) => ({
          id: poem.id,
          title: poem.title,
          note: `${poem.profiles.pen_name} · ${formatDate(poem.created_at)}`,
        }))}
      />
    </>
  )
}
