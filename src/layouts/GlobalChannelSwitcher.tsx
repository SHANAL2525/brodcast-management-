import { Layers, RadioTower, Tv } from 'lucide-react'
import { useChannelPreference } from '../state/channelPreference'

const options = [
  ['both', 'Both Channels', Layers, 'aria-pressed:bg-neutral-800'],
  ['APLUS TV', 'APLUS TV', RadioTower, 'aria-pressed:bg-red-700'],
  ['CHANNEL ONE', 'CHANNEL ONE', Tv, 'aria-pressed:bg-blue-800'],
] as const

export function GlobalChannelSwitcher() {
  const { scope, select } = useChannelPreference()
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-neutral-200 bg-white px-3 py-2.5 sm:px-5">
    <span className="text-sm font-semibold text-neutral-700">Show channel</span>
    <div role="group" aria-label="Show channel" className="grid w-full max-w-md grid-cols-3 gap-1 rounded-xl bg-neutral-100 p-1 sm:w-auto">
      {options.map(([key, label, Icon, color]) => <button key={key} type="button" aria-pressed={scope === key} onClick={() => select(key)}
        className={`inline-flex min-h-10 items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-center text-xs font-bold text-neutral-800 hover:bg-white aria-pressed:text-white sm:gap-2 sm:px-3 sm:text-sm ${color}`}>
        <Icon size={15} className="shrink-0" aria-hidden="true" /> <span>{label}</span>
      </button>)}
    </div>
  </div>
}
