'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

type Status = 'none' | 'pending' | 'failed'

const MESSAGES: Record<string, string> = {
  user_limit: '오늘 받을 수 있는 AI 비평을 모두 썼습니다. 내일 다시 요청해 주세요.',
  total_limit: '오늘 서비스 전체의 AI 비평 한도가 찼습니다. 내일 다시 요청해 주세요.',
  signed_out: '로그인이 풀렸습니다. 다시 로그인해 주세요.',
}
const FAILED = 'AI 비평을 쓰지 못했습니다. 다시 요청하면 오늘 횟수가 1회 더 줄어듭니다.'

/** Shown to the poem's author until the AI critique is saved. */
export function AiCritiqueRunner({ poemId, status }: { poemId: string; status: Status }) {
  const router = useRouter()
  const started = useRef(false)
  const [waiting, setWaiting] = useState(status !== 'failed')
  const [error, setError] = useState(status === 'failed' ? FAILED : '')

  const request = useCallback(async () => {
    setWaiting(true)
    setError('')
    try {
      const response = await fetch(`/api/poems/${poemId}/critique`, { method: 'POST' })
      const result: { status?: string } = await response.json()
      if (result.status === 'done') router.refresh()
      else if (result.status !== 'pending') {
        setWaiting(false)
        setError(MESSAGES[result.status ?? ''] ?? FAILED)
      }
      // 'pending': another request is writing it, so keep checking below.
    } catch {
      setWaiting(false)
      setError('연결이 끊겼습니다. 잠시 후 다시 확인해 주세요.')
    }
  }, [poemId, router])

  useEffect(() => {
    if (started.current || status === 'failed') return
    started.current = true
    // For a pending critique this only checks, or restarts one that stalled.
    void request()
  }, [request, status])

  useEffect(() => {
    if (!waiting) return
    const timer = setInterval(() => router.refresh(), 8000)
    return () => clearInterval(timer)
  }, [waiting, router])

  if (waiting) {
    return <p role="status">AI가 시를 읽고 있습니다. 1분 정도 걸릴 수 있습니다…</p>
  }
  return (
    <div>
      <p className="error" role="alert">{error}</p>
      <button className="quiet" onClick={request}>AI 비평 다시 요청</button>
    </div>
  )
}
