import { NextResponse } from 'next/server'
import { AI_MODEL, TOTAL_DAILY_LIMIT, USER_DAILY_LIMIT, writeCritique } from '@/lib/critique'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient, getUserId } from '@/lib/supabase/server'
import { isUuid } from '@/lib/validate'

// Must stay below the 3-minute retry window in claim_ai_critique.
export const maxDuration = 120

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ status: 'not_found' }, { status: 404 })

  const supabase = await createClient()
  const userId = await getUserId(supabase)
  if (!userId) return NextResponse.json({ status: 'signed_out' }, { status: 401 })

  const admin = createAdminClient()
  const { data: status, error } = await admin.rpc('claim_ai_critique', {
    p_poem_id: id,
    p_user_id: userId,
    p_user_limit: USER_DAILY_LIMIT,
    p_total_limit: TOTAL_DAILY_LIMIT,
  })
  if (error) {
    console.error('claim_ai_critique failed', error.code)
    return NextResponse.json({ status: 'failed' }, { status: 500 })
  }
  if (status === 'not_found') return NextResponse.json({ status }, { status: 404 })
  if (status === 'user_limit' || status === 'total_limit') {
    return NextResponse.json({ status }, { status: 429 })
  }
  if (status !== 'claimed') return NextResponse.json({ status })

  try {
    const { data: poem, error: readError } = await supabase
      .from('poems').select('title, body').eq('id', id).single()
    if (readError) throw new Error(`poem read failed: ${readError.code}`)

    const body = await writeCritique(poem)
    const { error: saveError } = await admin
      .from('ai_critiques').update({ status: 'done', body, model: AI_MODEL }).eq('poem_id', id)
    if (saveError) throw new Error(`critique save failed: ${saveError.code}`)
    return NextResponse.json({ status: 'done' })
  } catch (cause) {
    // Log only the error name and message: the full object can contain the poem.
    console.error('AI critique failed', cause instanceof Error ? `${cause.name}: ${cause.message}` : 'unknown')
    await admin.from('ai_critiques').update({ status: 'failed' }).eq('poem_id', id)
    return NextResponse.json({ status: 'failed' }, { status: 502 })
  }
}
