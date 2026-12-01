'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient, getUserId } from '@/lib/supabase/server'
import { isLength, isUuid, readText } from '@/lib/validate'

export type FormState = { error?: string; ok?: string }

const SAVE_ERROR = '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'

async function requireUser() {
  const supabase = await createClient()
  const userId = await getUserId(supabase)
  if (!userId) redirect('/login')
  return { supabase, userId }
}

export async function createPoem(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser()
  const title = readText(form, 'title').trim()
  // Keep leading spaces: indentation can be part of a poem.
  const body = readText(form, 'body').replace(/^\n+/, '').trimEnd()
  if (!isLength(title, 1, 100)) return { error: '제목을 1~100자로 적어주세요.' }
  if (!isLength(body, 1, 5000)) return { error: '시를 1~5,000자로 적어주세요.' }

  const { data, error } = await supabase
    .from('poems')
    .insert({ title, body, is_public: form.get('is_public') === 'on' })
    .select('id')
    .single()
  if (error) return { error: SAVE_ERROR }
  revalidatePath('/', 'layout')
  redirect(`/poems/${data.id}`)
}

export async function setVisibility(id: string, isPublic: boolean) {
  const { supabase, userId } = await requireUser()
  if (!isUuid(id)) throw new Error('Invalid poem')
  const { error } = await supabase
    .from('poems').update({ is_public: isPublic === true }).eq('id', id).eq('author_id', userId)
  if (error) throw new Error('Could not change visibility')
  revalidatePath('/', 'layout')
}

export async function deletePoem(id: string) {
  const { supabase, userId } = await requireUser()
  if (!isUuid(id)) throw new Error('Invalid poem')
  const { error } = await supabase.from('poems').delete().eq('id', id).eq('author_id', userId)
  if (error) throw new Error('Could not delete poem')
  revalidatePath('/', 'layout')
  redirect('/my')
}

export async function addCritique(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser()
  const poemId = readText(form, 'poem_id')
  const body = readText(form, 'body').trim()
  if (!isUuid(poemId)) return { error: SAVE_ERROR }
  if (!isLength(body, 10, 3000)) return { error: '비평을 10~3,000자로 적어주세요.' }
  // RLS allows this only for other people's public poems.
  const { error } = await supabase.from('critiques').insert({ poem_id: poemId, body })
  if (error) return { error: SAVE_ERROR }
  revalidatePath(`/poems/${poemId}`)
  return { ok: '비평을 남겼습니다.' }
}

export async function deleteCritique(id: string, poemId: string) {
  const { supabase } = await requireUser()
  if (!isUuid(id) || !isUuid(poemId)) throw new Error('Invalid critique')
  // RLS allows this only for the critic or the poem's author.
  const { error } = await supabase.from('critiques').delete().eq('id', id)
  if (error) throw new Error('Could not delete critique')
  revalidatePath(`/poems/${poemId}`)
}

export async function updatePenName(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser()
  const penName = readText(form, 'pen_name').trim()
  if (!isLength(penName, 1, 30)) return { error: '필명을 1~30자로 적어주세요.' }
  const { error } = await supabase
    .from('profiles').update({ pen_name: penName }).eq('id', userId)
  if (error) return { error: SAVE_ERROR }
  revalidatePath('/', 'layout')
  return { ok: '필명을 바꿨습니다.' }
}
