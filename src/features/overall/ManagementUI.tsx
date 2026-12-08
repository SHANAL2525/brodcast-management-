import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function ChoiceBar<T extends string>({ label, selected, choices, choose }: {
  label: string; selected: T; choices: readonly (readonly [T, string])[]; choose: (value: T) => void
}) {
  return <div className="flex flex-wrap gap-1 rounded-xl bg-neutral-100 p-1" role="group" aria-label={label}>
    {choices.map(([key, name]) => <button key={key} type="button" aria-pressed={key === selected}
      className="rounded-lg px-3 py-2 text-sm font-semibold text-neutral-700 hover:bg-white/70 aria-pressed:bg-white aria-pressed:text-red-800 aria-pressed:shadow-sm"
      onClick={() => choose(key)}>{name}</button>)}
  </div>
}

export function Stat({ label, value, icon, detail }: { label: string; value: ReactNode; icon?: ReactNode; detail?: ReactNode }) {
  return <div className="min-w-0 rounded-xl border border-neutral-200 bg-white p-3.5 shadow-sm sm:p-4">
    <div className="flex items-start gap-2 text-sm font-medium text-neutral-700">{icon}{label}</div>
    <div className="mt-2 break-words text-xl font-bold tabular-nums sm:text-2xl">{value}</div>
    {detail && <p className="mt-1 text-sm text-neutral-600">{detail}</p>}
  </div>
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'red' | 'blue' | 'purple' | 'teal' | 'green' | 'amber'; children: ReactNode }) {
  const colors = {
    neutral: 'bg-neutral-100 text-neutral-700', red: 'bg-red-50 text-red-900', blue: 'bg-blue-50 text-blue-900',
    purple: 'bg-purple-50 text-purple-900', teal: 'bg-teal-50 text-teal-900', green: 'bg-green-50 text-green-900', amber: 'bg-amber-50 text-amber-900',
  }
  return <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${colors[tone]}`}>{children}</span>
}

export function ActionLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="secondary-button inline-flex items-center gap-2" to={to}>{children}</Link>
}
