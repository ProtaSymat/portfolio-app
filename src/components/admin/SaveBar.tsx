'use client'

import { primaryButtonClass, secondaryButtonClass } from './AdminPageHeader'

export default function SaveBar({
  dirty,
  saving,
  status,
  saveLabel = 'Enregistrer',
  savingLabel = 'Enregistrement…',
  onReset,
  resetLabel = 'Annuler les modifications',
  form,
  onSave,
  disabled,
  secondary,
}: {
  dirty: boolean
  saving: boolean
  status?: React.ReactNode
  saveLabel?: string
  savingLabel?: string
  onReset?: () => void
  resetLabel?: string
  form?: string
  onSave?: () => void
  disabled?: boolean
  secondary?: React.ReactNode
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/20 bg-primary/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3">
        <p aria-live="polite" className="text-sm mr-auto">
          {status ??
            (dirty ? (
              <span className="text-amber-300">● Modifications non enregistrées</span>
            ) : (
              <span className="text-gray-400">Tout est enregistré</span>
            ))}
        </p>
        {secondary}
        {onReset && dirty && (
          <button type="button" onClick={onReset} disabled={saving} className={secondaryButtonClass}>
            {resetLabel}
          </button>
        )}
        <button
          type={form ? 'submit' : 'button'}
          form={form}
          onClick={form ? undefined : onSave}
          disabled={saving || disabled}
          className={primaryButtonClass}
        >
          {saving ? savingLabel : saveLabel}
        </button>
      </div>
    </div>
  )
}
