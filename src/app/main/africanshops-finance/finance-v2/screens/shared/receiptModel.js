// The receipt (reg-242): what the Transactions drawer, the downloaded image and the share text all show, built in one place so they can never
// disagree. Pure: takes the ledger statement row and the extras the receipt route returns; nothing here touches money logic.
// Money is in kobo; `fmt` writes kobo as naira text. Anything absent is left out, never invented.

const has = (v) => typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined;
const num = (v) => { const n = parseFloat(v ?? 0); return Number.isFinite(n) ? n : 0; };

export function receiptSummary(tx, extras, helpers) {
  const { isCredit, describeTx } = helpers;
  const credit = isCredit(tx);
  const status = String(tx?.status ?? 'COMPLETED').toUpperCase();
  const amount = Math.abs(num(tx?.amount));
  const fee = Math.abs(num(tx?.fee));
  const kind = extras ? extras.kind || 'OTHER' : 'OTHER';
  const { title } = describeTx(tx);

  // the timeline only exists for a payout the server could tell us about; a failed one shows where it stopped
  const steps = kind === 'PAYOUT' && Array.isArray(extras?.steps) ? extras.steps : [];

  const money = [];
  if (has(tx?.balanceBefore) && has(tx?.balanceAfter)) money.push({ label: 'Balance before', kobo: num(tx.balanceBefore), group: 'balance' }, { label: 'Balance after', kobo: num(tx.balanceAfter), group: 'balance' });
  money.push({ label: credit ? 'Amount received' : 'Amount', kobo: amount });
  if (fee > 0) money.push({ label: 'Transaction fee', kobo: fee });
  if (credit && fee > 0) money.push({ label: 'Added to your wallet', kobo: Math.max(0, amount - fee), strong: true });
  if (!credit && fee > 0) money.push({ label: 'Total debit', kobo: amount + fee, strong: true });

  const details = [];
  let typeWord = title;
  if (kind === 'PAYOUT') typeWord = title.toLowerCase().includes('withdraw') ? 'Withdrawal' : 'Transfer';
  details.push({ label: 'Transaction type', value: typeWord });
  if (kind === 'DEPOSIT') {
    const from = [extras.senderName, extras.senderBank].filter(has).join(' | ');
    if (from) details.push({ label: 'From', value: from });
    if (has(extras.senderNarration)) details.push({ label: 'Sender narration', value: extras.senderNarration });
  }
  if (kind === 'PAYOUT') {
    if (has(extras.nipSessionId)) details.push({ label: 'Session ID', value: extras.nipSessionId, copy: true });
    const ref = extras.transferReference || tx?.sourceReference || tx?.id;
    if (has(ref)) details.push({ label: 'Transaction reference', value: ref, copy: true });
    const who = [extras.accountName, extras.accountNumber].filter(has).join(' | ');
    if (who) details.push({ label: 'Beneficiary', value: who });
    if (has(extras.bankName)) details.push({ label: 'Beneficiary institution', value: extras.bankName });
    if (has(extras.narration)) details.push({ label: 'Narration', value: extras.narration });
  } else {
    const ref = tx?.sourceReference || tx?.id;
    if (has(ref)) details.push({ label: 'Transaction reference', value: ref, copy: true });
    if (has(tx?.description)) details.push({ label: 'Details', value: tx.description });
  }

  return {
    credit,
    status,
    title,
    amountKobo: amount,
    when: tx?.completedAt || tx?.createdAt || null,
    failed: kind === 'PAYOUT' && !!extras?.failed,
    steps,
    money,
    details,
    // "Beneficiary not credited?" only makes sense for money that left for a bank
    canReportNotCredited: !credit && kind === 'PAYOUT' && status === 'COMPLETED',
    reference: (kind === 'PAYOUT' && (extras.transferReference || tx?.sourceReference || tx?.id)) || tx?.sourceReference || tx?.id || '',
  };
}

/** The same receipt as plain lines of text, for the image and the share text. */
export function receiptLines(summary, { fmt, formatDate }) {
  const lines = [];
  lines.push({ t: 'head', text: summary.credit ? 'Money received' : summary.title });
  lines.push({ t: 'amount', text: `${summary.credit ? '+' : '−'}${fmt(summary.amountKobo)}`, tone: summary.status === 'COMPLETED' ? 'ok' : 'warn' });
  lines.push({ t: 'sub', text: `${summary.status === 'COMPLETED' ? 'Successful' : summary.status.charAt(0) + summary.status.slice(1).toLowerCase()} · ${formatDate(summary.when)}` });
  lines.push({ t: 'rule' });
  summary.money.forEach((m) => lines.push({ t: 'row', label: m.label, value: fmt(m.kobo), strong: !!m.strong }));
  if (summary.money.length) lines.push({ t: 'rule' });
  summary.details.forEach((d) => lines.push({ t: 'row', label: d.label, value: String(d.value) }));
  return lines;
}
