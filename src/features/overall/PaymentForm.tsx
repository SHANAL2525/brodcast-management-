import { useState } from 'react'
import { broadcastStore } from '../../state/browserStore'
import { EmptyState } from '../../shared/ui/EmptyState'
import { SlideOver } from '../../shared/ui/SlideOver'
import { Field, OverallForm } from './OverallUI'
import { field, value } from './uiHelpers'
import { colomboInstant, lkr, localInput, minorUnits } from './format'
import { recordPayment } from './operations'
import { refreshPaymentAlerts } from './paymentAlerts'
import { remainingAmountInput, type PaymentRow } from './paymentCollections'

export function PaymentForm({ payable, programmeId, close, now }: {
  payable: PaymentRow[]; programmeId: string | null; close: () => void; now: string
}) {
  const [availableAtOpen] = useState(() => payable.length > 0 && (!programmeId || payable.some(item => item.programme.id === programmeId)))
  const [selection, setSelection] = useState(() => payable.find(item => item.programme.id === programmeId)?.programme.id ?? '')
  const [amount, setAmount] = useState('')
  const chosen = payable.find(item => item.programme.id === selection)
  let amountMinor = 0
  let invalid = false
  if (amount.trim()) {
    try {
      amountMinor = minorUnits(amount)
      invalid = amountMinor <= 0 || Boolean(chosen && amountMinor > chosen.balance.outstandingMinor)
    } catch {
      invalid = true
    }
  }

  if (!availableAtOpen) {
    return <SlideOver title="Add Payment" onClose={close}>
      <EmptyState title="No balance to collect here" description="Choose a programme with money still due in the selected channel." />
    </SlideOver>
  }

  return <OverallForm title="Add Payment" onClose={close} submitLabel="Save Payment" onSave={fields => {
    const at = new Date().toISOString()
    broadcastStore.commit(current => refreshPaymentAlerts(recordPayment(current, value(fields, 'programme'), {
      amountMinor: minorUnits(value(fields, 'amount')), paidAt: colomboInstant(value(fields, 'paidAt')),
      method: value(fields, 'method'), reference: value(fields, 'reference'), notes: value(fields, 'notes'),
    }, at), at))
  }}>
    <Field label="Programme"><select aria-label="Payment programme" className={field} name="programme" required value={selection}
      onChange={event => { setSelection(event.target.value); setAmount('') }}>
      <option value="">Choose programme</option>{payable.map(item => <option key={item.programme.id} value={item.programme.id}>
        {item.programme.name} · {item.programme.channel}
      </option>)}
    </select></Field>
    {chosen && <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
      <p className="text-sm font-semibold text-neutral-700">{chosen.programme.name} · {chosen.programme.channel}</p>
      <p className="mt-1 text-sm">Current balance</p>
      <p className="text-2xl font-bold tabular-nums">{lkr(chosen.balance.outstandingMinor)}</p>
    </div>}
    <Field label="Amount being paid (LKR)"><input name="amount" className={field} required inputMode="decimal" value={amount}
      onChange={event => setAmount(event.target.value)} aria-invalid={invalid} aria-describedby={chosen ? 'payment-preview' : undefined} /></Field>
    {chosen && <div id="payment-preview" className="space-y-2" aria-live="polite">
      <button type="button" className="secondary-button" onClick={() => setAmount(remainingAmountInput(chosen.balance.outstandingMinor))}>Pay Full Remaining Amount</button>
      {invalid ? <p className="text-sm font-semibold text-red-800">Enter a positive LKR amount up to {lkr(chosen.balance.outstandingMinor)}.</p>
        : <p className="rounded-lg bg-green-50 p-3 text-sm text-green-900">Balance after this payment <strong className="ml-1">{lkr(chosen.balance.outstandingMinor - amountMinor)}</strong></p>}
    </div>}
    <Field label="Payment date and time (Sri Lanka time)"><input name="paidAt" className={field} type="datetime-local" required defaultValue={localInput(now)} /></Field>
    <Field label="Payment method"><select aria-label="Payment method" name="method" className={field} defaultValue="Bank transfer">
      <option>Bank transfer</option><option>Cash</option><option>Cheque</option><option>Card</option><option>Other</option>
    </select></Field>
    <details className="space-y-3 rounded-lg border border-neutral-200 p-3"><summary className="cursor-pointer font-semibold">Reference and notes (optional)</summary>
      <Field label="Reference number"><input name="reference" className={field} /></Field>
      <Field label="Notes"><textarea name="notes" className={field} rows={3} /></Field>
    </details>
  </OverallForm>
}
