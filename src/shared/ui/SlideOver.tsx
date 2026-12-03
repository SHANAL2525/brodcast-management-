import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

export function SlideOver({ title, subtitle, children, onClose, wide }: {
  title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) {
      element.showModal()
      closeButton.current?.focus()
    }
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby={titleId} onClose={onClose}
      className={`fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-full bg-white text-neutral-950 shadow-2xl backdrop:bg-neutral-950/35 ${wide ? 'sm:w-[680px]' : 'sm:w-[440px]'}`}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-neutral-200 px-5 py-5 sm:px-6">
          <div className="min-w-0 break-words">
            <h2 id={titleId} className="text-xl font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-neutral-600">{subtitle}</p>}
          </div>
          <button type="button" ref={closeButton} className="icon-button" aria-label="Close panel" onClick={() => dialog.current?.close()}>
            <X size={19} aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
