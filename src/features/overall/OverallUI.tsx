import { useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SlideOver } from '../../shared/ui/SlideOver'

export function OverallHeading({ title, action }: { title: string; action?: ReactNode }) {
  return <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
    <h1 className="text-[26px] font-semibold tracking-tight">{title}</h1>{action}
  </header>
}

export function OverallAction({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="inline-flex min-h-9 items-center justify-center rounded bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800">{children}</Link>
}

export function useOverallAction() {
  const [params, setParams] = useSearchParams()
  return { action: params.get('action'), programmeId: params.get('programme'), entryId: params.get('id'),
    close: () => setParams({}, { replace: true }) }
}

export function OverallForm({ title, children, onClose, onSave, submitLabel = 'Save changes' }: {
  title: string; children: ReactNode; onClose: () => void; onSave: (fields: FormData) => void; submitLabel?: string
}) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submitted = useRef(false)
  return <SlideOver title={title} wide onClose={onClose}>
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={event => {
      event.preventDefault()
      if (submitted.current) return
      submitted.current = true
      setSaving(true)
      try {
        onSave(new FormData(event.currentTarget))
        event.currentTarget.closest('dialog')?.close()
      } catch (failure) {
        submitted.current = false
        setSaving(false)
        setError(failure instanceof Error ? failure.message : 'The change could not be saved.')
      }
    }}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
        {children}
      </div>
      {error && <p role="alert" className="shrink-0 border-t border-red-200 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      <footer className="flex justify-end gap-2 border-t border-neutral-200 p-4">
        <button type="button" className="secondary-button" onClick={event => event.currentTarget.closest('dialog')?.close()}>Cancel</button>
        <button type="submit" disabled={saving} className="min-h-9 rounded bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60">{submitLabel}</button>
      </footer>
    </form>
  </SlideOver>
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0"><span className="filter-label">{label}</span>{children}</label>
}

export const value = (fields: FormData, name: string) => String(fields.get(name) ?? '')
export const field = 'field w-full'
export const card = 'min-w-0 overflow-hidden rounded-md border border-neutral-200 bg-white'
