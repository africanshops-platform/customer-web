/** Shown wherever a payment cannot start: says so plainly, and what happens next. */
export default function PaymentsDownNotice({ message }) {
	return (
		<div role="alert" data-testid="payments-down" className="mt-3 rounded-xl px-4 py-3 text-left" style={{ background: '#fffbeb', border: '2px solid #f59e0b' }}>
			<p className="text-sm font-extrabold" style={{ color: '#92400e' }}>⚠ Payments are temporarily unavailable</p>
			{message && <p className="mt-1 text-xs font-semibold" style={{ color: '#78350f' }}>{message}</p>}
			<p className="mt-1 text-xs" style={{ color: '#78350f' }}>No payment can start until this is back. Your order stays on this page. We check again every few seconds and the Pay button turns on by itself.</p>
		</div>
	);
}
