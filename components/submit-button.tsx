'use client'

import { useFormStatus } from 'react-dom'

export function SubmitButton({
  children, className, confirmText,
}: { children: React.ReactNode; className?: string; confirmText?: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      className={className}
      disabled={pending}
      onClick={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault()
      }}
    >
      {pending ? '처리 중…' : children}
    </button>
  )
}
