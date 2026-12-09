'use client'
import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { secondaryButtonClass } from '@/components/admin/AdminPageHeader'

export default function RefreshButton({ label = 'Revérifier' }: { label?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())} className={secondaryButtonClass}>
      {pending ? 'Vérification…' : label}
    </button>
  )
}
