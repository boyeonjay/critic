'use client'

export default function ErrorPage() {
  return (
    <>
      <h1>문제가 생겼습니다</h1>
      <p>잠시 후 다시 시도해 주세요.</p>
      <button onClick={() => window.location.reload()}>새로고침</button>
    </>
  )
}
