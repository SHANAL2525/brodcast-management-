import { collectionPercent } from './paymentCollections'
import { lkr } from './format'

const percent = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 1 })

export function CollectionProgress({ label, received, expected, remaining, showAmounts = true }: {
  label: string; received: number; expected: number; remaining: number; showAmounts?: boolean
}) {
  const completion = collectionPercent(received, expected)
  return <div className="space-y-2">
    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
      <span className="font-semibold text-neutral-700">{label}</span>
      <strong className="tabular-nums text-green-800">{percent.format(completion < 100 ? Math.min(completion, 99.9) : completion)}% collected</strong>
    </div>
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}
      className="h-2.5 overflow-hidden rounded-full bg-neutral-200">
      <div className="h-full rounded-full bg-green-600" style={{ width: `${completion}%` }} />
    </div>
    {showAmounts && <dl className="grid grid-cols-3 gap-2 text-sm">
      {([['Expected', expected], ['Received', received], ['Still due', remaining]] as const).map(([name, value]) => <div key={name}>
        <dt className="text-xs text-neutral-600">{name}</dt><dd className="break-words font-semibold tabular-nums">{lkr(value)}</dd>
      </div>)}
    </dl>}
  </div>
}
