'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function DeleteButton({ projectId, title }: { projectId: number; title: string }) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!confirm(`Supprimer définitivement « ${title} » ? Cette action est irréversible.`)) return

    setIsDeleting(true)
    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' })
      if (res.ok) {
        router.refresh()
      } else {
        const data = await res.json().catch(() => null)
        alert(data?.error ?? 'Erreur lors de la suppression')
      }
    } catch {
      alert('Erreur réseau')
    }
    setIsDeleting(false)
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      className="px-3 py-2 text-red-300 border border-red-500/40 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors disabled:opacity-60"
    >
      {isDeleting ? 'Suppression…' : 'Supprimer'}
    </button>
  )
}
