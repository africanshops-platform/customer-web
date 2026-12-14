import { receiptLines, receiptSummary } from '../receiptModel';

const helpers = {
  isCredit: (tx) => tx?.direction === 'IN' || tx?.direction === 'CREDIT',
  describeTx: (tx) => ({ title: tx?.description?.startsWith('Transfer') ? 'Transfer' : 'Bank deposit' })
};
const fmt = (k) => `N${(k / 100).toFixed(2)}`;
const out = {
  id: 'btx-1',
  direction: 'OUT',
  status: 'COMPLETED',
  amount: '100000',
  fee: '2000',
  balanceBefore: '5000000',
  balanceAfter: '4898000',
  sourceReference: 'TRF-btx-1',
  description: 'Transfer to EKE',
  createdAt: '2026-12-14T09:35:00Z'
};
const payout = {
  kind: 'PAYOUT',
  steps: [
    { key: 'initiated', label: 'Transfer initiated', done: true },
    { key: 'processed', label: 'Transfer processed', done: true },
    { key: 'received', label: 'Received by GTBank', done: true }
  ],
  bankName: 'GTBank',
  accountName: 'EKE FERDINAND',
  accountNumber: '0116734852',
  nipSessionId: '0000ABC',
  transferReference: 'TRF-btx-1',
  narration: 'check'
};

describe('receiptSummary (reg-242)', () => {
  it('a payout shows balance before and after, amount, one fee, total debit, session id, bank and destination', () => {
    const s = receiptSummary(out, payout, helpers);
    expect(s.money.map((m) => m.label)).toEqual(['Balance before', 'Balance after', 'Amount', 'Transaction fee', 'Total debit']);
    expect(s.money.find((m) => m.label === 'Total debit').kobo).toBe(102000);
    expect(s.steps).toHaveLength(3);
    const byLabel = Object.fromEntries(s.details.map((d) => [d.label, d]));
    expect(byLabel['Session ID']).toMatchObject({ value: '0000ABC', copy: true });
    expect(byLabel.Beneficiary.value).toBe('EKE FERDINAND | 0116734852');
    expect(byLabel['Beneficiary institution'].value).toBe('GTBank');
    expect(s.canReportNotCredited).toBe(true);
  });

  it('leaves out what is not known: no session id, no fee, no balances', () => {
    const s = receiptSummary({ ...out, fee: '0', balanceBefore: null, balanceAfter: null }, { kind: 'PAYOUT', steps: [], failed: false, transferReference: 'TRF-x' }, helpers);
    expect(s.money.map((m) => m.label)).toEqual(['Amount']);
    expect(s.details.map((d) => d.label)).not.toContain('Session ID');
  });

  it('an incoming transfer shows the sender and what was added after the one fee', () => {
    const s = receiptSummary(
      { id: 'b2', direction: 'IN', status: 'COMPLETED', amount: '200000', fee: '2500', description: 'DVA deposit via Paystack', sourceReference: 'r1' },
      { kind: 'DEPOSIT', senderName: 'EKE F', senderBank: 'Moniepoint' },
      helpers
    );
    expect(s.details.find((d) => d.label === 'From').value).toBe('EKE F | Moniepoint');
    expect(s.money.find((m) => m.label === 'Added to your wallet').kobo).toBe(197500);
    expect(s.canReportNotCredited).toBe(false);
  });

  it('a failed payout is flagged and offers no "not credited" help', () => {
    const s = receiptSummary({ ...out, status: 'FAILED' }, { ...payout, failed: true }, helpers);
    expect(s.failed).toBe(true);
    expect(s.canReportNotCredited).toBe(false);
  });

  it('works with no extras at all (an older transaction): the statement row alone is enough', () => {
    const s = receiptSummary(out, null, helpers);
    expect(s.steps).toEqual([]);
    expect(s.details.map((d) => d.label)).toContain('Transaction reference');
  });

  it('the same lines feed the image and the share text', () => {
    const lines = receiptLines(receiptSummary(out, payout, helpers), { fmt, formatDate: () => '14 Dec 2026' });
    expect(lines[0]).toMatchObject({ t: 'head' });
    expect(lines.filter((l) => l.t === 'row').some((l) => l.label === 'Session ID' && l.value === '0000ABC')).toBe(true);
  });
});
