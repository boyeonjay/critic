import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { deleteCritique, deletePoem, setVisibility } from '@/app/actions'
import { AiCritiqueRunner } from '@/components/ai-critique'
import { CritiqueForm } from '@/components/forms'
import { SubmitButton } from '@/components/submit-button'
import { formatDate } from '@/lib/format'
import { createClient, getUserId } from '@/lib/supabase/server'
import { isUuid } from '@/lib/validate'

// Keeps poem titles out of tab titles, link previews and search results.
export const metadata: Metadata = { title: '시', robots: { index: false } }

type Poem = {
  id: string; title: string; body: string; is_public: boolean
  author_id: string; created_at: string; profiles: { pen_name: string }
}
type Critique = {
  id: string; body: string; author_id: string; created_at: string
  profiles: { pen_name: string }
}

export default async function PoemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) notFound()

  const supabase = await createClient()
  // RLS hides other people's private poems, so they look like missing pages.
  const [userId, poemResult, aiResult, critiquesResult] = await Promise.all([
    getUserId(supabase),
    supabase.from('poems')
      .select('id, title, body, is_public, author_id, created_at, profiles!poems_author_id_fkey(pen_name)')
      .eq('id', id).maybeSingle().overrideTypes<Poem, { merge: false }>(),
    supabase.from('ai_critiques').select('status, body').eq('poem_id', id).maybeSingle(),
    supabase.from('critiques')
      .select('id, body, author_id, created_at, profiles!critiques_author_id_fkey(pen_name)')
      .eq('poem_id', id).order('created_at').overrideTypes<Critique[], { merge: false }>(),
  ])
  if (poemResult.error || aiResult.error || critiquesResult.error) {
    throw new Error('Could not load poem')
  }
  const poem = poemResult.data
  if (!poem) notFound()

  const ai = aiResult.data
  const critiques = critiquesResult.data
  const isAuthor = userId === poem.author_id

  return (
    <>
      <article>
        <h1>{poem.title}</h1>
        <p className="muted">
          {poem.profiles.pen_name} · {formatDate(poem.created_at)} ·{' '}
          {poem.is_public ? '공개' : '비공개'}
        </p>
        <div className="poem">{poem.body}</div>
      </article>

      {isAuthor && (
        <div className="actions">
          <form action={setVisibility.bind(null, poem.id, !poem.is_public)}>
            <SubmitButton
              className="quiet"
              confirmText={poem.is_public
                ? undefined
                : '이 시와 AI 비평을 누구나 볼 수 있게 됩니다. 공모전이나 문예지에서는 이미 발표한 작품으로 볼 수 있습니다. 공개할까요?'}
            >
              {poem.is_public ? '비공개로 바꾸기' : '공개하기'}
            </SubmitButton>
          </form>
          <form action={deletePoem.bind(null, poem.id)}>
            <SubmitButton
              className="quiet"
              confirmText="시와 비평이 모두 삭제되며 되돌릴 수 없습니다. 삭제할까요?"
            >
              삭제
            </SubmitButton>
          </form>
        </div>
      )}

      <section>
        <h2>AI 비평</h2>
        {ai?.status === 'done' ? (
          <div className="critique">
            <div className="text">{ai.body}</div>
            <p className="muted">AI가 쓴 비평입니다. 여러 해석 가운데 하나로 읽어주세요.</p>
          </div>
        ) : isAuthor ? (
          <AiCritiqueRunner
            key={ai?.status ?? 'none'}
            poemId={poem.id}
            status={ai?.status === 'pending' || ai?.status === 'failed' ? ai.status : 'none'}
          />
        ) : (
          <p className="muted">아직 AI 비평이 없습니다.</p>
        )}
      </section>

      <section>
        <h2>독자 비평</h2>
        {critiques.map((critique) => (
          <div className="critique" key={critique.id}>
            <p className="muted">
              {critique.profiles.pen_name} · {formatDate(critique.created_at)}
            </p>
            <div className="text">{critique.body}</div>
            {(isAuthor || userId === critique.author_id) && (
              <form action={deleteCritique.bind(null, critique.id, poem.id)}>
                <SubmitButton className="link" confirmText="이 비평을 삭제할까요?">삭제</SubmitButton>
              </form>
            )}
          </div>
        ))}
        {!critiques.length && (
          <p className="muted">
            {poem.is_public
              ? '아직 독자 비평이 없습니다.'
              : '시를 공개하면 다른 독자의 비평을 받을 수 있습니다.'}
          </p>
        )}
        {poem.is_public && !isAuthor && (userId
          ? <CritiqueForm poemId={poem.id} />
          : <p><Link href="/login">로그인</Link>하면 비평을 남길 수 있습니다.</p>)}
      </section>
    </>
  )
}
