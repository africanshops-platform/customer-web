import { useMemo, useState } from 'react';
import { receiptLines, receiptSummary } from './receiptModel';
import { downloadReceiptImage, shareReceipt } from './receiptImage';

// The receipt drawer's content (reg-242), in the style of the receipts people already trust from their banks: a status header, a three-step timeline,
// balance before and after, the money, and the details (copyable session ID and reference). The statement row gives the money; the receipt route
// adds the bank name, the bank's session ID and the sender. Share and Download use the same lines, so what is saved is what is on screen.
export default function TransactionReceipt({ tx, extras, tokens, helpers, onClose, statusLabel, bankLabelFor }) {
  const { nairaFull } = helpers;
  const summary = useMemo(() => receiptSummary(tx, extras, helpers), [tx, extras, helpers]);
  const [note, setNote] = useState('');
  const [help, setHelp] = useState(false);
  const when = summary.when ? new Date(summary.when).toLocaleString('en-NG', { dateStyle: 'full', timeStyle: 'short' }) : '—';
  const lines = useMemo(() => receiptLines(summary, { fmt: nairaFull, formatDate: (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '') }), [summary, nairaFull]);
  const fileBase = `AfricanShops-receipt-${String(summary.reference || 'transaction').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24)}`;
  const text = lines.map((l) => (l.t === 'row' ? `${l.label}: ${l.value}` : l.text || '')).filter(Boolean).join('\n');

  const flash = (m) => { setNote(m); setTimeout(() => setNote(''), 2200); };
  const copy = async (value, what) => { try { await navigator.clipboard.writeText(String(value)); flash(`${what} copied`); } catch { flash('Could not copy'); } };
  const toneOk = summary.status === 'COMPLETED' && !summary.failed;
  const stepColor = (done) => {
    if (summary.failed) return tokens.danger;
    return done ? tokens.success : tokens.borderColor;
  };
  const shareNote = (r) => {
    if (r === 'copied') return 'Receipt copied to share';
    return r === 'failed' ? 'Could not share' : '';
  };

  const supportText = [
    'Beneficiary not credited',
    `Amount: ${nairaFull(summary.amountKobo)}`,
    `Date: ${when}`,
    ...summary.details.filter((d) => ['Session ID', 'Transaction reference', 'Beneficiary', 'Beneficiary institution'].includes(d.label)).map((d) => `${d.label}: ${d.value}`),
  ].join('\n');

  const chipStyle = { background: 'none', border: `1px solid ${tokens.borderColor}`, borderRadius: 14, padding: '12px 8px', cursor: 'pointer', color: tokens.textPrimary, fontWeight: 700, fontSize: 13, flex: 1 };

  return (
    <>
      <button type="button" onClick={onClose} style={{ color: tokens.textMuted, fontWeight: 700, background: 'none', border: 0, cursor: 'pointer', marginBottom: 10 }}>✕ Close</button>

      <div style={{ textAlign: 'center', padding: '6px 0 2px' }}>
        <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', color: tokens.textMuted }}>{summary.credit ? '↓ CREDIT' : '↑ DEBIT'}</span>
        <h1 style={{ fontSize: 30, margin: '4px 0', color: tokens.textPrimary }}>{summary.credit ? '+' : '−'}{nairaFull(summary.amountKobo)}</h1>
        <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', borderRadius: 99, padding: '3px 10px', background: toneOk ? tokens.successBg : tokens.warningBg, color: toneOk ? tokens.success : tokens.warning }}>
          {summary.failed ? 'FAILED' : (statusLabel[summary.status] ?? summary.status).toUpperCase()}
        </span>
        <p style={{ margin: '8px 0 0', color: tokens.textSecondary, fontSize: 13 }}>{when}</p>
      </div>

      {summary.steps.length > 0 && (
        <div style={{ display: 'flex', margin: '18px 0 6px' }} aria-label="Progress">
          {summary.steps.map((s, i) => (
            <div key={s.key} style={{ flex: 1, textAlign: 'center', position: 'relative' }}>
              {i > 0 && <div style={{ position: 'absolute', top: 11, left: '-50%', width: '100%', height: 3, background: stepColor(s.done) }} />}
              <div style={{ position: 'relative', width: 24, height: 24, borderRadius: '50%', margin: '0 auto 6px', display: 'grid', placeItems: 'center', background: stepColor(s.done), color: '#fff', fontSize: 13, fontWeight: 800 }}>{s.done ? '✓' : ''}</div>
              <span style={{ fontSize: 11.5, color: tokens.textSecondary }}>{s.label}</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ border: `1px dashed ${tokens.borderColor}`, borderRadius: 18, padding: '6px 16px', margin: '16px 0', background: tokens.pageBg }}>
        {summary.money.map((m, i, arr) => (
          <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: i < arr.length - 1 ? `1px dashed ${tokens.borderColor}` : 0, fontSize: 14, color: tokens.textSecondary }}>
            <span>{m.label}</span>
            <b style={{ color: tokens.textPrimary, fontSize: m.strong ? 16 : 14 }}>{nairaFull(m.kobo)}</b>
          </div>
        ))}
      </div>

      <div style={{ fontWeight: 800, color: tokens.textPrimary, margin: '14px 0 4px' }}>Other details</div>
      <div style={{ border: `1px dashed ${tokens.borderColor}`, borderRadius: 18, padding: '2px 16px', background: tokens.pageBg }}>
        {summary.details.map((d, i, arr) => (
          <div key={d.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < arr.length - 1 ? `1px dashed ${tokens.borderColor}` : 0, fontSize: 14, color: tokens.textSecondary }}>
            <span style={{ flex: 'none' }}>{d.label}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <b style={{ color: tokens.textPrimary, textAlign: 'right', wordBreak: 'break-all', fontSize: d.copy ? 12 : 14 }}>{d.value}</b>
              {d.copy && <button type="button" onClick={() => copy(d.value, d.label)} aria-label={`Copy ${d.label}`} style={{ background: 'none', border: 0, cursor: 'pointer', color: tokens.accent ?? tokens.success, fontWeight: 800, fontSize: 12 }}>Copy</button>}
            </span>
          </div>
        ))}
      </div>

      {summary.canReportNotCredited && (
        <div style={{ margin: '14px 0' }}>
          <button type="button" onClick={() => setHelp((v) => !v)} style={{ ...chipStyle, width: '100%', textAlign: 'left', padding: 14, color: tokens.warning }}>⚠ Beneficiary not credited?</button>
          {help && (
            <div style={{ border: `1px solid ${tokens.borderColor}`, borderRadius: 14, padding: 14, marginTop: 8, fontSize: 13.5, color: tokens.textSecondary, lineHeight: 1.5 }}>
              Most bank transfers arrive within minutes. If {bankLabelFor(extras)} has not credited the beneficiary, ask them to check with their bank using the session ID and reference above. Nothing is lost: if a transfer fails, the money returns to your wallet.
              <button type="button" onClick={() => copy(supportText, 'Details')} style={{ ...chipStyle, width: '100%', marginTop: 10 }}>Copy the details for the bank</button>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, margin: '16px 0 6px' }}>
        <button type="button" style={chipStyle} onClick={async () => { const r = await shareReceipt(lines, fileBase, text); flash(shareNote(r)); }}>Share</button>
        <button type="button" style={chipStyle} onClick={() => downloadReceiptImage(lines, fileBase).then(() => flash('Receipt saved'))}>Download</button>
      </div>
      <div style={{ minHeight: 20, textAlign: 'center', fontSize: 13, color: tokens.success }} role="status">{note}</div>
    </>
  );
}
