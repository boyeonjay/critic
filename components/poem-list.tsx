import Link from 'next/link'

export type PoemItem = { id: string; title: string; note: string }

export function PoemList({ poems, empty }: { poems: PoemItem[]; empty: string }) {
  if (!poems.length) return <p className="muted">{empty}</p>
  return (
    <ul className="list">
      {poems.map((poem) => (
        <li key={poem.id}>
          <Link href={`/poems/${poem.id}`} prefetch={false}>
            <strong>{poem.title}</strong>
            <div className="muted">{poem.note}</div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
