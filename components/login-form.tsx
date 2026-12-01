'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setState('sending')
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      setState(error ? 'error' : 'sent')
    } catch {
      setState('error')
    }
  }

  if (state === 'sent') {
    return (
      <p role="status">
        로그인 링크를 보냈습니다. 지금 쓰는 브라우저에서 메일의 링크를 열어주세요.
      </p>
    )
  }
  return (
    <form onSubmit={submit} className="stack">
      <label>
        이메일
        <input type="email" required autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      {state === 'error' && (
        <p className="error" role="alert">
          메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.
        </p>
      )}
      <button disabled={state === 'sending'}>
        {state === 'sending' ? '보내는 중…' : '로그인 링크 받기'}
      </button>
    </form>
  )
}
