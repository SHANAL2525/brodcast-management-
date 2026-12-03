import { Check, Minus } from 'lucide-react'

export function ProductionStageIndicator({ completed, label, count }: {
  completed: boolean; label: string; count?: string
}) {
  return (
    <span role="img" aria-label={`${label}: ${count ? `${count}, ` : ''}${completed ? 'completed' : 'incomplete'}`}
      className={`inline-flex h-7 w-14 items-center justify-center gap-0.5 rounded-[3px] border text-xs font-semibold tabular-nums ${completed ? 'border-red-700 bg-red-700 text-white' : 'border-neutral-300 bg-white text-neutral-700'}`}>
      {completed && <Check aria-hidden="true" size={count ? 12 : 15} strokeWidth={2.8} />}
      {count ?? (!completed && <Minus aria-hidden="true" size={13} className="text-neutral-400" />)}
    </span>
  )
}
