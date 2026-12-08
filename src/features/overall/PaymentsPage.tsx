import { CircleAlert, CircleCheck, Coins, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { useCurrentInstant } from '../../shared/useCurrentInstant'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { SlideOver } from '../../shared/ui/SlideOver'
import { broadcastStore } from '../../state/browserStore'
import { paymentBalance } from '../payments/balance'
import { Field, OverallAction, OverallForm, OverallHeading } from './OverallUI'
import { card, field, value } from './uiHelpers'
import { useOverallAction } from './useOverallAction'
import { colomboInstant, lkr, localInput, minorUnits } from './format'
import { recordPayment } from './operations'

import { ActionLink, Badge, ChoiceBar, Stat } from './ManagementUI'
import { paymentChoices, paymentStatuses, type PaymentStatus } from './paymentPresentation'
import { dateTitle } from './calendar'

const views = [['cards', 'Cards'], ['table', 'Table']] as const
const priority: Record<PaymentStatus, number> = { overdue: 0, partial: 1, unpaid: 1, paid: 2, nonPaid: 3 }

export function PaymentsPage() {
  const data = useStore(broadcastStore, state => state.data)
  const modal = useOverallAction()
  const now = useCurrentInstant()
  const [view, setView] = useState<'cards' | 'table'>('cards')
  const [status, setStatus] = useState<PaymentStatus | ''>('')
  if (!data) return <EmptyState title="Payment data unavailable" />
  const rows = data.programmes.map(programme => ({ programme, balance: paymentBalance(programme, data.payments, now) }))
  const visible = rows.filter(row => !status || row.balance.status === status).sort((a, b) => priority[a.balance.status] - priority[b.balance.status])
  const totals = rows.reduce((result, { programme, balance }) => {
    if (programme.payment.type !== 'paid') return result
    return { agreed: result.agreed + programme.payment.agreedMinor, received: result.received + balance.receivedMinor,
      due: result.due + balance.outstandingMinor, overdue: result.overdue + (balance.status === 'overdue' ? balance.outstandingMinor : 0) }
  }, { agreed: 0, received: 0, due: 0, overdue: 0 })
  const payable = rows.filter(item => item.balance.outstandingMinor > 0)
  const chosen = rows.find(item => item.programme.id === modal.programmeId)
  const transactions = data.payments.filter(item => item.programmeId === chosen?.programme.id)
    .sort((first, second) => second.paidAt.localeCompare(first.paidAt))
  return <>
    <OverallHeading title="Payments" description="See what has been paid, what is due, and which payments are late." action={payable.length > 0 && <OverallAction to="?action=new">Add Payment</OverallAction>} />
    <div className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
      <Stat label="Total agreed amount" value={lkr(totals.agreed)} icon={<Coins size={17} aria-hidden="true" />} />
      <Stat label="Money received" value={lkr(totals.received)} icon={<CircleCheck className="text-green-700" size={17} aria-hidden="true" />} />
      <Stat label="Money still due" value={lkr(totals.due)} icon={<Wallet className="text-amber-800" size={17} aria-hidden="true" />} />
      <Stat label="Overdue amount" value={lkr(totals.overdue)} icon={<CircleAlert className="text-red-700" size={17} aria-hidden="true" />} />
    </div>
    <div className="mb-4 flex flex-wrap justify-between gap-2"><ChoiceBar label="Filter payments" selected={status} choose={setStatus} choices={paymentChoices} /><ChoiceBar label="Payments view" selected={view} choose={setView} choices={views} /></div>
    <section className="min-w-0" aria-label="Programme payments">
      {view === 'cards' && visible.length > 0 && <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{visible.map(({ programme, balance }) => {
        const presentation = paymentStatuses[balance.status]
        const agreement = programme.payment
        return <li key={programme.id} className={`flex min-w-0 flex-col gap-3 rounded-2xl border bg-white p-4 shadow-sm ${balance.status === 'overdue' ? 'border-red-200' : 'border-neutral-200'}`}>
          <div className="flex flex-wrap justify-between gap-2">
            <div className="min-w-0"><Link to={`?action=view&programme=${programme.id}`} className="break-words text-lg font-bold hover:text-red-800">{programme.name}</Link><p className="text-sm text-neutral-600">{programme.channel}</p></div>
            <Badge tone={presentation.tone}>{presentation.label}</Badge>
          </div>
          {agreement.type === 'paid' ? <>
            <dl className="grid grid-cols-2 gap-2.5 text-sm">
              <div><dt className="text-neutral-600">Agreed</dt><dd className="break-words font-bold">{lkr(agreement.agreedMinor)}</dd></div>
              <div><dt className="text-neutral-600">Received</dt><dd className="break-words font-bold">{lkr(balance.receivedMinor)}</dd></div>
              <div><dt className="text-neutral-600">Still due</dt><dd className="break-words font-bold">{lkr(balance.outstandingMinor)}</dd></div>
              <div><dt className="text-neutral-600">Due date</dt><dd className="font-semibold">{dateTitle(agreement.dueDate, { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
            </dl>
            <progress aria-label={`Payment progress for ${programme.name}`} value={balance.receivedMinor} max={agreement.agreedMinor}
              className={`h-2 w-full overflow-hidden rounded-full bg-neutral-100 [&::-webkit-progress-bar]:bg-neutral-100 [&::-webkit-progress-value]:rounded-full ${balance.status === 'paid' ? '[&::-webkit-progress-value]:bg-green-600 [&::-moz-progress-bar]:bg-green-600' : '[&::-webkit-progress-value]:bg-amber-500 [&::-moz-progress-bar]:bg-amber-500'}`} />
          </> : <p className="text-sm text-neutral-600">No payment is expected for this programme.</p>}
          <div className="mt-auto flex flex-wrap gap-2">
            {balance.outstandingMinor > 0 && <ActionLink to={`?action=new&programme=${programme.id}`}>Add Payment</ActionLink>}
            <ActionLink to={`?action=view&programme=${programme.id}`}>Payment History</ActionLink>
          </div>
        </li>
      })}</ul>}
      {view === 'table' && visible.length > 0 && <div className={`${card} relative overflow-auto focus-visible:outline-offset-[-2px]`} role="region" aria-label="Payment ledger table" tabIndex={0}><table className="overall-table">
        <thead><tr><th>Programme</th><th>Agreed</th><th>Received</th><th>Outstanding</th><th>Due date</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{visible.map(({ programme, balance }) => <tr key={programme.id}>
          <th scope="row">{programme.name}</th>
          <td>{programme.payment.type === 'paid' ? lkr(programme.payment.agreedMinor) : '—'}</td>
          <td>{programme.payment.type === 'paid' ? lkr(balance.receivedMinor) : '—'}</td>
          <td>{programme.payment.type === 'paid' ? lkr(balance.outstandingMinor) : '—'}</td>
          <td>{programme.payment.type === 'paid' ? programme.payment.dueDate : '—'}</td>
          <td>{paymentStatuses[balance.status].label}</td>
          <td className="space-x-3 whitespace-nowrap">
            <Link className="font-semibold text-red-800 underline" to={`?action=view&programme=${programme.id}`}>History<span className="sr-only"> for {programme.name}</span></Link>
            {balance.outstandingMinor > 0 && <Link className="font-semibold text-red-800 underline" to={`?action=new&programme=${programme.id}`}>Record<span className="sr-only"> for {programme.name}</span></Link>}
          </td>
        </tr>)}</tbody>
      </table></div>}
      {visible.length === 0 && <EmptyState title="No payments match this filter" />}
    </section>
    {modal.action === 'view' && chosen && <SlideOver title={chosen.programme.name} subtitle="Payment history" onClose={modal.close} wide>
      <div className="space-y-4 overflow-auto p-5">
        <p className="text-sm font-semibold">{paymentStatuses[chosen.balance.status].label} · {lkr(chosen.balance.outstandingMinor)} outstanding</p>
        {transactions.length ? <ul className="divide-y divide-neutral-200">
          {transactions.map(item => <li className="space-y-1 py-3 text-sm" key={item.id}>
            <p className="font-semibold">{lkr(item.amountMinor)} · {item.method}</p>
            <p>Paid {formatBroadcastTime(item.paidAt)}</p>
            <p className="text-neutral-600">Recorded by {item.recordedBy.name} · {formatBroadcastTime(item.recordedAt)}</p>
            {item.reference && <p>Reference {item.reference}</p>}{item.notes && <p>{item.notes}</p>}
          </li>)}
        </ul> : <EmptyState title="No recorded transactions" />}
      </div>
    </SlideOver>}
    {modal.action === 'new' && (payable.length ? <OverallForm title="Record payment" key={modal.programmeId ?? 'new'} onClose={modal.close}
      submitLabel="Record payment" onSave={fields => broadcastStore.commit(current => recordPayment(current, value(fields, 'programme'), {
        amountMinor: minorUnits(value(fields, 'amount')), paidAt: colomboInstant(value(fields, 'paidAt')),
        method: value(fields, 'method'), reference: value(fields, 'reference'), notes: value(fields, 'notes'),
      }, new Date().toISOString()))}>
      <Field label="Programme and outstanding balance"><select aria-label="Payment programme" className={field} name="programme" required
        defaultValue={chosen && chosen.balance.outstandingMinor > 0 ? chosen.programme.id : ''}>
        <option value="">Choose programme</option>{payable.map(item => <option key={item.programme.id} value={item.programme.id}>
          {item.programme.name} · {lkr(item.balance.outstandingMinor)}
        </option>)}
      </select></Field>
      <Field label="Amount (LKR)"><input name="amount" className={field} required inputMode="decimal" /></Field>
      <Field label="Payment date and time (Sri Lanka time)"><input name="paidAt" className={field} type="datetime-local" required defaultValue={localInput(now)} /></Field>
      <Field label="Payment method"><select aria-label="Payment method" name="method" className={field} defaultValue="Bank transfer">
        <option>Bank transfer</option><option>Cash</option><option>Cheque</option><option>Card</option><option>Other</option>
      </select></Field>
      <Field label="Reference (optional)"><input name="reference" className={field} /></Field>
      <Field label="Notes (optional)"><textarea name="notes" rows={3} className={field} /></Field>
    </OverallForm> : <SlideOver title="Record payment" onClose={modal.close}>
      <EmptyState title="No outstanding payments" description="Payments can be recorded for programmes with an outstanding balance." />
    </SlideOver>)}
  </>
}
