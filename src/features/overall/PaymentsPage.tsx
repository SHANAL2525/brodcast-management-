import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { SlideOver } from '../../shared/ui/SlideOver'
import { broadcastStore } from '../../state/browserStore'
import { paymentBalance } from '../payments/balance'
import { card, field, Field, OverallAction, OverallForm, OverallHeading, useOverallAction, value } from './OverallUI'
import { colomboInstant, lkr, localInput, minorUnits } from './format'
import { recordPayment } from './operations'

const labels = { nonPaid: 'Non-paid', unpaid: 'Unpaid', overdue: 'Overdue', paid: 'Fully paid', partial: 'Partially paid' }

export function PaymentsPage() {
  const data = useStore(broadcastStore, state => state.data)
  const modal = useOverallAction()
  if (!data) return <EmptyState title="Payment data unavailable" />
  const now = new Date().toISOString()
  const rows = data.programmes.map(programme => ({ programme, balance: paymentBalance(programme, data.payments, now) }))
  const payable = rows.filter(item => item.balance.outstandingMinor > 0)
  const chosen = rows.find(item => item.programme.id === modal.programmeId)
  const transactions = data.payments.filter(item => item.programmeId === chosen?.programme.id)
    .sort((first, second) => second.paidAt.localeCompare(first.paidAt))
  return <>
    <OverallHeading title="Payments" action={payable.length > 0 && <OverallAction to="?action=new">Record Payment</OverallAction>} />
    <section className={card}>
      {rows.length ? <div className="relative overflow-auto focus-visible:outline-offset-[-2px]" role="region" aria-label="Payment ledger table" tabIndex={0}><table className="overall-table">
        <thead><tr><th>Programme</th><th>Agreed</th><th>Received</th><th>Outstanding</th><th>Due date</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(({ programme, balance }) => <tr key={programme.id}>
          <th scope="row">{programme.name}</th>
          <td>{programme.payment.type === 'paid' ? lkr(programme.payment.agreedMinor) : '—'}</td>
          <td>{programme.payment.type === 'paid' ? lkr(balance.receivedMinor) : '—'}</td>
          <td>{programme.payment.type === 'paid' ? lkr(balance.outstandingMinor) : '—'}</td>
          <td>{programme.payment.type === 'paid' ? programme.payment.dueDate : '—'}</td>
          <td>{labels[balance.status]}</td>
          <td className="space-x-3 whitespace-nowrap">
            <Link className="font-semibold text-red-800 underline" to={`?action=view&programme=${programme.id}`}>History<span className="sr-only"> for {programme.name}</span></Link>
            {balance.outstandingMinor > 0 && <Link className="font-semibold text-red-800 underline" to={`?action=new&programme=${programme.id}`}>Record<span className="sr-only"> for {programme.name}</span></Link>}
          </td>
        </tr>)}</tbody>
      </table></div> : <EmptyState title="No programme payment records" />}
    </section>
    {modal.action === 'view' && chosen && <SlideOver title={chosen.programme.name} subtitle="Payment history" onClose={modal.close} wide>
      <div className="space-y-4 overflow-auto p-5">
        <p className="text-sm font-semibold">{labels[chosen.balance.status]} · {lkr(chosen.balance.outstandingMinor)} outstanding</p>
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
