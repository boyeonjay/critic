import Link from 'next/link'

export default function NotFound() {
  return (
    <>
      <h1>찾을 수 없습니다</h1>
      <p>삭제되었거나 공개되지 않은 페이지입니다.</p>
      <p><Link href="/">처음으로</Link></p>
    </>
  )
}
