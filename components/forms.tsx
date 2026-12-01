'use client'

import { useActionState, useEffect, useState } from 'react'
import { addCritique, createPoem, updatePenName, type FormState } from '@/app/actions'
import { SubmitButton } from './submit-button'

const initial: FormState = {}

function Message({ state }: { state: FormState }) {
  if (state.error) return <p className="error" role="alert">{state.error}</p>
  if (state.ok) return <p role="status">{state.ok}</p>
  return null
}

// Text fields are controlled because React resets uncontrolled fields after an
// action, which would erase the writer's text when saving fails.
export function PoemForm() {
  const [state, action] = useActionState(createPoem, initial)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  return (
    <form action={action} className="stack">
      <label>
        제목
        <input type="text" name="title" required maxLength={100}
          value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label>
        시
        <textarea name="body" className="poem-input" required rows={14} maxLength={5000}
          value={body} onChange={(e) => setBody(e.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" name="is_public"
          checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
        모두에게 공개하고 다른 독자의 비평도 받기
      </label>
      <p className="muted">
        체크하지 않으면 다른 이용자에게 보이지 않습니다. 공개한 시는 공모전이나 문예지에서
        이미 발표한 작품으로 볼 수 있습니다. 공개 여부와 상관없이, 비평을 쓰기 위해 시의
        제목과 본문을 외부 AI 서비스로 보냅니다.
      </p>
      <Message state={state} />
      <SubmitButton>올리고 AI 비평 받기</SubmitButton>
    </form>
  )
}

export function CritiqueForm({ poemId }: { poemId: string }) {
  const [body, setBody] = useState('')
  // Send the poem id as a field: using .bind() here made submissions without
  // JavaScript hang.
  const [state, action] = useActionState(addCritique, initial)
  useEffect(() => {
    if (state.ok) setBody('')
  }, [state])
  return (
    <form action={action} className="stack">
      <input type="hidden" name="poem_id" value={poemId} />
      <label>
        비평 남기기
        <textarea name="body" required rows={6} minLength={10} maxLength={3000}
          placeholder="어느 구절이 어떻게 읽혔는지 적어주세요."
          value={body} onChange={(e) => setBody(e.target.value)} />
      </label>
      <Message state={state} />
      <SubmitButton>비평 남기기</SubmitButton>
    </form>
  )
}

export function PenNameForm({ penName }: { penName: string }) {
  const [state, action] = useActionState(updatePenName, initial)
  const [value, setValue] = useState(penName)
  return (
    <form action={action} className="stack">
      <label>
        필명
        <input type="text" name="pen_name" required maxLength={30}
          value={value} onChange={(e) => setValue(e.target.value)} />
      </label>
      <p className="muted">공개한 시와 남긴 비평에 표시됩니다. 이메일 주소는 공개되지 않습니다.</p>
      <Message state={state} />
      <SubmitButton className="quiet">필명 저장</SubmitButton>
    </form>
  )
}
