import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { formatCurrency } from 'src/app/main/vendors-shop/PosUtils';
import { paymentSummary } from 'src/app/main/zrootclient/shared/paymentSummary';
import { DeliveryCodeSuccessCard } from '../components/DeliveryCodeCard';
import { Shower, Check, rise, card, label, btn } from '../../buz-foodmart/FoodOrderPlaced';

const O = '#ea580c';
const LINE = '#eadfce';

// Whole naira, except an amount with kobo (a card fee) which must read exactly as charged.
const money = (n) => (Math.round(n * 100) % 100 === 0 ? `₦${formatCurrency(n)}` : `₦${Number(n).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

/**
 * reg-203: the marketplace order-placed screen, drawn like the stay-booked and food-order-placed ones: the check draws itself, a falling shower, a ticket with the
 * items, the reference and what was paid, what happens next and the next steps. Everything shown is already on the order; the platform fee is never itemised
 * (one Transaction fee, Free from the wallet).
 */
function PaymentSuccessful({ userName = 'Guest', order, orderId, userEmail, deliveryCode = null }) {
	const still = useReducedMotion();
	const [copied, setCopied] = useState(false);
	const first = String(userName || 'there').split(' ')[0];
	const ref = String(order?.id ?? orderId ?? '').slice(-8).toUpperCase();
	const items = (order?.orderItems ?? []).filter((it) => !it.isCanceled);
	const wallet = order?.paymentMethod === 'WALLET';
	const itemsPrice = Number(order?.itemsPrice ?? 0);
	const shipping = Number(order?.shippingPrice ?? 0);
	const vat = Number(order?.taxPrice ?? 0);
	// The order keeps its total WITHOUT the card's Transaction fee; what the card was charged is on the payment record (null when it has no usable amount).
	const charged = paymentSummary(order?.totalPrice, order?.paymentResult);
	const fee = wallet ? 0 : Number(charged?.gatewayFeeNaira ?? 0);
	const total = Number(order?.totalPrice ?? 0) + fee;
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(ref);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch (e) {
			/* copying is a convenience only */
		}
	};
	const steps = [
		['✓', 'Payment received', 'Held safely until your order is delivered.', false],
		['✓', 'The sellers are told', 'Each shop gets its part of your order to pack.', false],
		['3', 'On its way to your pickup point', 'Give the delivery code only when your items are in your hands.', true]
	];

	return (
		<div style={{ position: 'relative', width: '100%', maxWidth: 1060, margin: '0 auto' }}>
			{!still && <Shower />}
			<div style={{ position: 'relative', zIndex: 1, overflow: 'hidden', borderRadius: 26, background: '#fff', border: `1px solid ${LINE}`, boxShadow: '0 30px 70px rgba(124,58,10,.14)' }}>
				<div style={{ textAlign: 'center', padding: '44px 20px 26px', background: 'linear-gradient(180deg,#fff3e3,#fff)' }}>
					<div style={{ width: 104, margin: '0 auto 14px' }}><Check still={still} /></div>
					<motion.h1 {...rise(still, 1.1)} style={{ margin: 0, fontSize: 32, letterSpacing: '-.02em' }}>Order placed, {first}!</motion.h1>
					<motion.p {...rise(still, 1.25)} style={{ margin: '6px 0 0', color: '#6b6358' }}>Your order is confirmed and the sellers are getting it ready.</motion.p>
					<motion.span {...rise(still, 1.4)} style={{ display: 'inline-block', marginTop: 14, padding: '7px 14px', borderRadius: 99, background: '#ecfdf3', border: '1px solid #bbf7d0', color: '#15803d', fontWeight: 800, fontSize: 13 }}>
						{wallet ? '✓ Paid from your AfricanShops wallet · Transaction fee Free' : '✓ Payment received'}
					</motion.span>
				</div>
				<div style={{ display: 'flex', flexWrap: 'wrap', gap: 22, padding: '8px 26px 28px' }}>
					<motion.div {...rise(still, 1.5)} style={{ ...card, flex: '1 1 340px', overflow: 'hidden', alignSelf: 'flex-start' }}>
						<div style={{ height: 96, display: 'flex', alignItems: 'flex-end', padding: 14, color: '#fff', fontWeight: 800, fontSize: 18, background: `linear-gradient(135deg,#fdba74,${O} 60%,#9a3412)`, textShadow: '0 2px 10px rgba(0,0,0,.35)' }}>
							Your order · {items.length} {items.length === 1 ? 'item' : 'items'}
						</div>
						<div style={{ padding: '10px 16px 4px' }}>
							{items.map((it, i) => (
								<div key={it.id ?? i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: i < items.length - 1 ? `1px solid ${LINE}` : 0 }}>
									{it.image ? <img src={it.image} alt="" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover', flex: 'none' }} /> : <span style={{ width: 44, height: 44, borderRadius: 12, background: '#fff1e3', display: 'grid', placeItems: 'center', flex: 'none' }}>🛍️</span>}
									<div style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.name}</b><span style={{ fontSize: 12.5, color: '#6b6358' }}>Qty {it.quantity}</span></div>
									<b style={{ fontSize: 14 }}>{money(Number(it.price) * Number(it.quantity))}</b>
								</div>
							))}
						</div>
						<div style={{ borderTop: `2px dashed ${LINE}`, marginTop: 8 }} />
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', gap: 10 }}>
							<div><small style={label}>Order reference</small><code style={{ display: 'block', fontSize: 15, fontWeight: 700, letterSpacing: '.06em' }}>#{ref}</code></div>
							<button type="button" onClick={copy} style={{ border: `1px solid ${LINE}`, background: '#fff', borderRadius: 99, padding: '7px 14px', fontWeight: 800, color: O, cursor: 'pointer' }}>{copied ? 'Copied' : 'Copy'}</button>
						</div>
						<div style={{ padding: '0 16px 16px', fontSize: 14 }}>
							{[['Items', money(itemsPrice)], ['Delivery', money(shipping)], [Number(vat) > 0 ? 'VAT' : 'VAT (none charged)', money(vat)], ['Transaction fee', fee > 0 ? money(fee) : 'Free']].map(([k, v]) => (
								<div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', color: '#6b6358' }}><span>{k}</span><span>{v}</span></div>
							))}
							<div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${LINE}`, marginTop: 4, paddingTop: 9, fontWeight: 800, fontSize: 16 }}><span>Total paid</span><span>{money(total)}</span></div>
						</div>
					</motion.div>
					<div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 14 }}>
						<motion.div {...rise(still, 1.65)} style={{ ...card, padding: 16 }}>
							<h3 style={{ margin: '0 0 10px', fontSize: 15 }}>What happens next</h3>
							{steps.map(([d, b, s, next]) => (
								<div key={b} style={{ display: 'flex', gap: 12, padding: '8px 0' }}>
									<i style={{ flex: 'none', width: 26, height: 26, borderRadius: '50%', display: 'grid', placeItems: 'center', fontStyle: 'normal', fontSize: 13, fontWeight: 800, background: next ? '#fff7ed' : '#ecfdf3', color: next ? O : '#15803d', border: `1px solid ${next ? '#fed7aa' : '#bbf7d0'}` }}>{d}</i>
									<div><b style={{ display: 'block', fontSize: 14 }}>{b}</b><span style={{ fontSize: 13, color: '#6b6358' }}>{s}</span></div>
								</div>
							))}
						</motion.div>
						<motion.div {...rise(still, 1.72)}>
							<DeliveryCodeSuccessCard code={deliveryCode} orderViewPath={`/marketplace/user/orders/${orderId}/view-order`} />
						</motion.div>
						{userEmail && (
							<motion.div {...rise(still, 1.78)} style={{ ...card, padding: 14, background: '#f8fafc', fontSize: 13, color: '#475569' }}>
								<b>Receipt sent.</b> An invoice and receipt are on their way to {userEmail}.
							</motion.div>
						)}
						<motion.div {...rise(still, 1.85)} style={{ display: 'grid', gap: 10 }}>
							<Link to={`/marketplace/user/orders/${orderId}/view-order`} style={btn(true)}>Track my order</Link>
							<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
								<Link to="/marketplace/user/orders" style={btn(false)}>My orders</Link>
								<Link to="/marketplace/shop" style={btn(false)}>Continue shopping</Link>
							</div>
						</motion.div>
					</div>
				</div>
			</div>
		</div>
	);
}

export default PaymentSuccessful;
