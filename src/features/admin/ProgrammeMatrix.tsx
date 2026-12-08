import { TriangleAlert } from 'lucide-react'
import { stages, type BroadcastData, type Programme, type Stage } from '../../domain/models'
import { EmptyState } from '../../shared/ui/EmptyState'
import { shootingProgress } from '../production/progress'
import { stageLabels } from '../production/stageLabels'
import { paymentWarning, stageComplete } from './monitoring'
import { ProductionStageIndicator } from './ProductionStageIndicator'

const shortStageLabels: Record<Stage, string> = {
  shooting: 'Shooting', editing: 'Editing', preview: 'Video Check', approval: 'Approval',
  telecastHandover: 'Sent to TV', socialHandover: 'Sent to Social', socialUpload: 'Uploaded',
}

export function ShootingCounter({ programme }: { programme: Programme }) {
  const { completed, planned, done } = shootingProgress(programme)
  return <ProductionStageIndicator completed={done} label="Shooting" count={`${completed}/${planned}`} />
}

export function PaymentWarning({ description }: { description: string | null }) {
  return description ? <span role="img" aria-label={description} title={description} className="inline-flex text-amber-700">
    <TriangleAlert size={17} aria-hidden="true" />
  </span> : <span aria-hidden="true" className="text-neutral-400">—</span>
}

export function ProgrammeMatrix({ programmes, payments, now, openProgramme }: {
  programmes: Programme[]; payments: BroadcastData['payments']; now: string; openProgramme: (id: string) => void
}) {
  if (!programmes.length) return <EmptyState title="No matching programmes" description="Adjust or clear the filters to see more programmes." />
  return (
    <div tabIndex={0} role="region" aria-label="Scrollable production matrix" className="max-h-[65vh] overflow-auto focus-visible:outline-offset-[-2px]">
      <table className="matrix" aria-label="Production matrix">
        <thead>
          <tr>
            <th scope="col">Programme</th><th scope="col">Channel</th><th scope="col">Indoor / Outdoor</th>
            {stages.map(stage => <th className="text-center" scope="col" key={stage} aria-label={stageLabels[stage]} title={stageLabels[stage]}>{shortStageLabels[stage]}</th>)}
            <th scope="col" className="text-center">Payment<br />alert</th>
          </tr>
        </thead>
        <tbody>
          {programmes.map(programme => (
            <tr key={programme.id} onClick={event => {
              event.currentTarget.querySelector('button')?.focus({ preventScroll: true })
              openProgramme(programme.id)
            }} className="cursor-pointer hover:bg-red-50/50">
              <th scope="row">
                <div className="flex max-w-[240px] items-center gap-2">
                <button type="button" title={programme.name} className="min-w-0 truncate text-left font-semibold text-neutral-900 hover:text-red-800"
                  onClick={event => { event.stopPropagation(); openProgramme(programme.id) }}>{programme.name}</button>
                <span className="shrink-0 whitespace-nowrap text-[11px] font-normal text-neutral-600">{programme.id}</span>
                </div>
              </th>
              <td><span className="whitespace-nowrap text-xs font-semibold text-neutral-700">{programme.channel}</span></td>
              <td className="text-xs text-neutral-600">{programme.type}</td>
              {stages.map(stage => <td key={stage} className="text-center">
                {stage === 'shooting' ? <ShootingCounter programme={programme} /> :
                  <ProductionStageIndicator label={stageLabels[stage]} completed={stageComplete(programme, stage)} />}
              </td>)}
              <td className="text-center"><PaymentWarning description={paymentWarning(programme, payments, now)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
