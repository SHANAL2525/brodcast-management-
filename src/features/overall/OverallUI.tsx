import { isValidElement, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SlideOver } from '../../shared/ui/SlideOver'

export function OverallHeading({ title, action, description }: { title: string; action?: ReactNode; description?: string }) {
  return <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
    <div><h1 className="text-3xl font-bold tracking-tight">{title}</h1>{description && <p className="mt-1 text-sm text-neutral-600">{description}</p>}</div>{action}
  </header>
}

export function OverallAction({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="inline-flex min-h-9 items-center justify-center rounded bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800">{children}</Link>
}

export function OverallForm({ title, children, onClose, onSave, submitLabel = 'Save changes' }: {
  title: string; children: ReactNode; onClose: () => void; onSave: (fields: FormData) => void; submitLabel?: string
}) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submitted = useRef(false)
  return <SlideOver title={title} wide onClose={onClose}>
    <form className="flex min-h-0 flex-1 flex-col" onInvalidCapture={event => {
      const section = event.target instanceof HTMLElement ? event.target.closest('details') : null
      if (section) section.open = true
    }} onSubmit={event => {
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
  return <label className="block min-w-0"><span className="filter-label">{label}{isValidElement<{ required?: boolean }>(children) && children.props.required && <span aria-hidden="true" className="ml-1 text-red-700">*</span>}</span>{children}</label>
}
