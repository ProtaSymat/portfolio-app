'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function DeleteButton({ projectId }: { projectId: number }) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce projet ?')) return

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
      onClick={handleDelete}
      disabled={isDeleting}
      className="flex-1 text-center py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors disabled:opacity-60"
    >
      {isDeleting ? 'Suppression…' : 'Supprimer'}
    </button>
  )
}
