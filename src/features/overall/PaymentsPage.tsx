import { CircleAlert, CircleCheck, Coins, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { channels, type BroadcastData } from '../../domain/models'
import { useCurrentInstant } from '../../shared/useCurrentInstant'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { SlideOver } from '../../shared/ui/SlideOver'
import { useChannelData } from '../../state/channelData'
import { useChannelPreference } from '../../state/channelPreference'
import { Field, OverallAction, OverallHeading } from './OverallUI'
import { card, field } from './uiHelpers'
import { useOverallAction } from './useOverallAction'
import { lkr } from './format'
import { ActionLink, Badge, ChoiceBar, Stat } from './ManagementUI'
import { paymentStatuses } from './paymentPresentation'
import { dateTitle } from './calendar'
import { CollectionProgress } from './CollectionProgress'
import { PaymentForm } from './PaymentForm'
import { collectionTotals, inPaymentCategory, paymentRows, selectPaymentRows, type CollectionFilter, type PaymentCategory, type PaymentRow } from './paymentCollections'

const views = [['cards', 'Cards'], ['table', 'Table']] as const
const categories = [['collect', 'To Collect'], ['overdue', 'Overdue'], ['paid', 'Fully Paid'], ['nonPaid', 'Non-paid'], ['all', 'All Payments']] as const
const dueTitle = (day: string) => dateTitle(day, { day: 'numeric', month: 'short', year: 'numeric' })

function PaymentActions({ row, showHistory = true }: { row: PaymentRow; showHistory?: boolean }) {
  const { programme, balance } = row
  return <div className="flex flex-wrap gap-2">
    {balance.outstandingMinor > 0 && <ActionLink to={`?action=new&programme=${programme.id}`}>Add Payment</ActionLink>}
    {showHistory && <ActionLink to={`?action=view&programme=${programme.id}`}>View Payment History</ActionLink>}
    <ActionLink to={`/overall/programmes?action=view&id=${programme.id}`}>View Programme</ActionLink>
  </div>
}

function PaymentCard({ row }: { row: PaymentRow }) {
  const { programme, balance } = row
  const presentation = paymentStatuses[balance.status]
  const agreement = programme.payment
  return <li className={`flex min-w-0 flex-col gap-3 rounded-2xl border bg-white p-4 shadow-sm ${balance.status === 'overdue' ? 'border-red-200' : 'border-neutral-200'}`}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <Link to={`?action=view&programme=${programme.id}`} className="break-words text-lg font-bold hover:text-red-800">{programme.name}</Link>
        <p className="text-sm text-neutral-600">{programme.channel}</p>
      </div>
      <Badge tone={presentation.tone}>{presentation.label}</Badge>
    </div>
    {agreement.type === 'paid' ? <>
      <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 ${balance.status === 'overdue' ? 'bg-red-50 text-red-900' : 'bg-neutral-50 text-neutral-900'}`}>
        <div><p className="text-sm font-medium">Money still due</p><p className="text-2xl font-bold tabular-nums">{lkr(balance.outstandingMinor)}</p></div>
        <p className="text-sm">Due {dueTitle(agreement.dueDate)}</p>
      </div>
      <CollectionProgress label={`Collection for ${programme.name}`} received={balance.receivedMinor} expected={agreement.agreedMinor}
        remaining={balance.outstandingMinor} showAmounts={false} />
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div><dt className="text-neutral-600">Agreed</dt><dd className="font-semibold tabular-nums">{lkr(agreement.agreedMinor)}</dd></div>
        <div><dt className="text-neutral-600">Received</dt><dd className="font-semibold tabular-nums">{lkr(balance.receivedMinor)}</dd></div>
      </dl>
    </> : <p className="text-sm text-neutral-600">No payment is expected for this programme.</p>}
    <div className="mt-auto pt-1"><PaymentActions row={row} /></div>
  </li>
}

function PaymentDetails({ row, payments, close }: { row: PaymentRow; payments: BroadcastData['payments']; close: () => void }) {
  const { programme, balance } = row
  const presentation = paymentStatuses[balance.status]
  const agreement = programme.payment
  const transactions = payments.filter(item => item.programmeId === programme.id).sort((a, b) => b.paidAt.localeCompare(a.paidAt))
  return <SlideOver title={programme.name} subtitle={`Payment history · ${programme.channel}`} onClose={close} wide>
    <div className="min-h-0 space-y-5 overflow-auto p-5">
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><Badge tone={presentation.tone}>{presentation.label}</Badge>
          {agreement.type === 'paid' && <span className="text-sm font-medium">Due {dueTitle(agreement.dueDate)}</span>}
        </div>
        {agreement.type === 'paid' ? <CollectionProgress label="Collection progress" received={balance.receivedMinor} expected={agreement.agreedMinor} remaining={balance.outstandingMinor} />
          : <p className="text-sm text-neutral-600">No payment is expected for this programme.</p>}
      </div>
      <PaymentActions row={row} showHistory={false} />
      <section aria-labelledby="transaction-heading"><h3 id="transaction-heading" className="mb-3 text-lg font-bold">Transactions</h3>
        {transactions.length ? <ol className="space-y-3">{transactions.map(item => <li className="space-y-2 rounded-xl border border-neutral-200 border-l-4 border-l-green-600 p-4 text-sm" key={item.id}>
          <div className="flex flex-wrap items-baseline justify-between gap-2"><strong className="text-lg tabular-nums">{lkr(item.amountMinor)}</strong><span>{item.method}</span></div>
          <dl className="grid grid-cols-2 gap-2">
            <div><dt className="text-neutral-600">Paid at</dt><dd>{formatBroadcastTime(item.paidAt)}</dd></div>
            <div><dt className="text-neutral-600">Recorded by</dt><dd>{item.recordedBy.name}</dd></div>
            <div><dt className="text-neutral-600">Reference</dt><dd className="break-words">{item.reference ?? '—'}</dd></div>
            <div><dt className="text-neutral-600">Recorded at</dt><dd>{formatBroadcastTime(item.recordedAt)}</dd></div>
            {item.notes && <div className="col-span-2"><dt className="text-neutral-600">Notes</dt><dd className="break-words">{item.notes}</dd></div>}
          </dl>
        </li>)}</ol> : <EmptyState title="No recorded transactions" />}
      </section>
    </div>
  </SlideOver>
}

export function PaymentsPage() {
  const data = useChannelData()
  const scope = useChannelPreference(state => state.scope)
  const modal = useOverallAction()
  const now = useCurrentInstant()
  const [view, setView] = useState<'cards' | 'table'>('cards')
  const [category, setCategory] = useState<PaymentCategory>('collect')
  const [collectionFilter, setCollectionFilter] = useState<CollectionFilter>('')
  if (!data) return <EmptyState title="Payment data unavailable" />
  const rows = paymentRows(data, now)
  const totals = collectionTotals(rows)
  const payable = rows.filter(row => row.balance.outstandingMinor > 0)
  const visible = selectPaymentRows(rows, category, collectionFilter, now)
  const chosen = rows.find(item => item.programme.id === modal.programmeId)
  const choices = categories.map(([key, label]) => [key, `${label} (${rows.filter(row => inPaymentCategory(row, key)).length})`] as const)
  return <>
    <OverallHeading title="Payments" description="See how much to collect, what was paid, and which payments are late." action={payable.length > 0 && <OverallAction to="?action=new">Add Payment</OverallAction>} />
    <div className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
      <Stat label="Total Expected" value={lkr(totals.expected)} icon={<Coins size={17} aria-hidden="true" />} />
      <Stat label="Money Received" value={lkr(totals.received)} icon={<CircleCheck className="text-green-700" size={17} aria-hidden="true" />} />
      <Stat label="Money Still Due" value={lkr(totals.remaining)} icon={<Wallet className="text-amber-800" size={17} aria-hidden="true" />} />
      <Stat label="Overdue Money" value={lkr(totals.overdue)} icon={<CircleAlert className="text-red-700" size={17} aria-hidden="true" />}
        detail={`${totals.overdueCount} late ${totals.overdueCount === 1 ? 'programme' : 'programmes'}`} />
    </div>
    <section className="mb-5 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm" aria-label="Payment collection overview">
      <CollectionProgress label="Total collected" expected={totals.expected} received={totals.received} remaining={totals.remaining} showAmounts={false} />
      {scope === 'both' && <div className="mt-4 grid gap-3 sm:grid-cols-2" aria-label="Channel comparison">
        {channels.map(channel => {
          const channelTotals = collectionTotals(rows.filter(row => row.programme.channel === channel))
          return <section key={channel} className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3" aria-label={channel}>
            <Badge tone={channel === 'APLUS TV' ? 'red' : 'blue'}>{channel}</Badge>
            <CollectionProgress label={`${channel} collection`} expected={channelTotals.expected} received={channelTotals.received} remaining={channelTotals.remaining} />
            <p className="text-sm text-red-900">Overdue <strong>{lkr(channelTotals.overdue)}</strong></p>
          </section>
        })}
      </div>}
    </section>
    <div className="mb-4 space-y-2">
      <div className="flex flex-wrap justify-between gap-2"><ChoiceBar label="Payment categories" selected={category} choose={setCategory} choices={choices} /><ChoiceBar label="Payments view" selected={view} choose={setView} choices={views} /></div>
      {category === 'collect' && <Field label="Show balances"><select aria-label="Filter balances to collect" className={field} value={collectionFilter}
        onChange={event => setCollectionFilter(event.target.value as CollectionFilter)}>
        <option value="">All balances due</option><option value="unpaid">Unpaid</option><option value="partial">Partially paid</option><option value="soon">Due in the next 7 days</option>
      </select></Field>}
    </div>
    <section className="min-w-0" aria-label="Programme payments">
      {view === 'cards' && visible.length > 0 && <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{visible.map(row => <PaymentCard key={row.programme.id} row={row} />)}</ul>}
      {view === 'table' && visible.length > 0 && <div className={`${card} relative overflow-auto focus-visible:outline-offset-[-2px]`} role="region" aria-label="Payment ledger table" tabIndex={0}>
        <table className="overall-table"><thead><tr><th>Programme</th><th>Agreed</th><th>Received</th><th>Still due</th><th>Due date</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{visible.map(row => {
            const { programme, balance } = row
            const agreement = programme.payment.type === 'paid' ? programme.payment : undefined
            return <tr key={programme.id}>
              <th scope="row">{programme.name}<small className="block font-normal text-neutral-600">{programme.channel}</small></th>
              <td>{agreement ? lkr(agreement.agreedMinor) : '—'}</td><td>{agreement ? lkr(balance.receivedMinor) : '—'}</td><td>{agreement ? lkr(balance.outstandingMinor) : '—'}</td>
              <td>{agreement ? dueTitle(agreement.dueDate) : '—'}</td><td>{paymentStatuses[balance.status].label}</td>
              <td><PaymentActions row={row} /></td>
            </tr>
          })}</tbody>
        </table></div>}
      {visible.length === 0 && <EmptyState title="No payments match this view" />}
    </section>
    {modal.action === 'view' && (chosen ? <PaymentDetails row={chosen} payments={data.payments} close={modal.close} />
      : <SlideOver title="Payment history" onClose={modal.close}><EmptyState title="This programme is outside the selected channel" /></SlideOver>)}
    {modal.action === 'new' && <PaymentForm key={`${scope}:${modal.programmeId ?? ''}`} payable={payable} programmeId={modal.programmeId} close={modal.close} now={now} />}
  </>
}
