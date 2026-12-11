import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { formatCurrency } from 'src/app/main/vendors-shop/PosUtils';
import { DeliveryCodeSuccessCard } from '../buz-marketplace/components/DeliveryCodeCard';

const O = '#ea580c';
const O2 = '#f97316';
const LINE = '#eadfce';
const SHOWER = ['#f97316', '#ea580c', '#facc15', '#fb923c', '#f59e0b', '#15803d'];

/** Falling celebration shower, the same as the stay-booked screen. Positions are fixed per mount. */
export function Shower() {
	const drops = useMemo(
		() => Array.from({ length: 44 }, (_, i) => ({ left: `${(i * 37 + Math.random() * 20) % 100}%`, size: 8 + Math.round(Math.random() * 7), color: SHOWER[i % SHOWER.length], dur: 4 + Math.random() * 4, delay: Math.random() * 6, round: i % 3 === 0 })),
		[]
	);

	return (
		<div aria-hidden="true" data-testid="shower" style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 5 }}>
			{drops.map((d, i) => (
				<motion.span
					key={i}
					style={{ position: 'absolute', top: -30, left: d.left, width: d.size, height: d.size, background: d.color, borderRadius: d.round ? '50%' : 3, opacity: 0.75 }}
					animate={{ y: '110vh', rotate: 540 }}
					transition={{ duration: d.dur, delay: d.delay, repeat: Infinity, ease: 'linear' }}
				/>
			))}
		</div>
	);
}

export function Check({ still }) {
	return (
		<svg viewBox="0 0 104 104" width="104" height="104" aria-hidden="true">
			<motion.circle cx="52" cy="52" r="48" fill="none" stroke={O} strokeWidth="6" strokeLinecap="round" transform="rotate(-90 52 52)" initial={{ pathLength: still ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.1 }} />
			<motion.path d="M32 54 L47 69 L74 38" fill="none" stroke={O} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: still ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.85 }} />
		</svg>
	);
}

export const rise = (still, delay) => ({ initial: still ? false : { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: still ? 0 : delay } });
export const card = { border: `1px solid ${LINE}`, borderRadius: 20, background: '#fff' };
export const label = { color: '#6b6358', textTransform: 'uppercase', letterSpacing: '.08em', fontSize: 11, fontWeight: 700 };
export const btn = (primary) => ({ display: 'block', textAlign: 'center', border: primary ? 0 : `1px solid ${LINE}`, borderRadius: 14, padding: '14px', fontWeight: 800, fontSize: 15, cursor: 'pointer', textDecoration: 'none', color: primary ? '#fff' : '#1f1a14', background: primary ? `linear-gradient(135deg, ${O2}, ${O})` : '#fff', boxShadow: primary ? '0 10px 22px rgba(234,88,12,.3)' : 'none' });

/**
 * reg-170: the food-order-placed screen, drawn like the stay-booked one: the check draws itself, a falling shower, a ticket with the items, the reference and what
 * was paid, what happens next and the next steps. Everything shown is already on the order; the platform fee is never itemised (one Transaction fee, Free from the wallet).
 */
export default function FoodOrderPlaced({ userName, order, orderId, userEmail, deliveryCode, isDelivery, offer, cardFeeKobo = 0 }) {
	const still = useReducedMotion();
	const [copied, setCopied] = useState(false);
	const first = String(userName || 'there').split(' ')[0];
	const ref = String(order?.id ?? orderId ?? '').slice(-8).toUpperCase();
	const items = order?.foodOrderItems ?? [];
	const wallet = order?.paymentMethod === 'WALLET';
	const itemsPrice = Number(order?.itemsPrice ?? 0);
	const shipping = Number(order?.shippingPrice ?? 0);
	const vat = Number(order?.taxPrice ?? 0);
	// The order keeps its total WITHOUT the card's Transaction fee, so the fee the checkout quoted (passed along on the card path) is shown and added here.
	const cardFee = wallet ? 0 : Math.max(0, Number(cardFeeKobo || 0)) / 100;
	const total = Number(order?.totalPrice ?? 0) + cardFee;
	const fee = Math.max(0, total - itemsPrice - shipping - vat);
	// Whole naira, except an amount with kobo (a card fee) which must read exactly as charged.
	const money = (n) => (Math.round(n * 100) % 100 === 0 ? `₦${formatCurrency(n)}` : `₦${Number(n).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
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
		['✓', 'Payment received', 'Held safely until your food is delivered.', false],
		['✓', 'The restaurant is told', 'Your order is in their kitchen queue.', false],
		['3', isDelivery ? 'It is on its way to you' : 'Ready for you to collect', isDelivery ? 'Give the delivery code only when your food is in your hands.' : 'Show your order reference at the counter.', true]
	];

	return (
		<div style={{ position: 'relative', width: '100%', maxWidth: 1060, margin: '0 auto' }}>
			{!still && <Shower />}
			<div style={{ position: 'relative', zIndex: 1, overflow: 'hidden', borderRadius: 26, background: '#fff', border: `1px solid ${LINE}`, boxShadow: '0 30px 70px rgba(124,58,10,.14)' }}>
				<div style={{ textAlign: 'center', padding: '44px 20px 26px', background: 'linear-gradient(180deg,#fff3e3,#fff)' }}>
					<div style={{ width: 104, margin: '0 auto 14px' }}><Check still={still} /></div>
					<motion.h1 {...rise(still, 1.1)} style={{ margin: 0, fontSize: 32, letterSpacing: '-.02em' }}>Order placed, {first}!</motion.h1>
					<motion.p {...rise(still, 1.25)} style={{ margin: '6px 0 0', color: '#6b6358' }}>The restaurant has your order and the kitchen is getting to work.</motion.p>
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
									{it.image ? <img src={it.image} alt="" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover', flex: 'none' }} /> : <span style={{ width: 44, height: 44, borderRadius: 12, background: '#fff1e3', display: 'grid', placeItems: 'center', flex: 'none' }}>🍽</span>}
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
							{[['Food', money(itemsPrice)], ['Delivery', money(shipping)], ['VAT (7.5%)', money(vat)], ['Transaction fee', wallet || fee === 0 ? 'Free' : money(fee)]].map(([k, v]) => (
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
						{isDelivery && (
							<motion.div {...rise(still, 1.72)}>
								<DeliveryCodeSuccessCard code={deliveryCode} orderViewPath={`/foodmarts/user/food-orders/${orderId}/view`} who="the restaurant's rider" />
							</motion.div>
						)}
						{offer}
						{userEmail && (
							<motion.div {...rise(still, 1.78)} style={{ ...card, padding: 14, background: '#f8fafc', fontSize: 13, color: '#475569' }}>
								<b>Receipt sent.</b> An invoice and receipt are on their way to {userEmail}.
							</motion.div>
						)}
						<motion.div {...rise(still, 1.85)} style={{ display: 'grid', gap: 10 }}>
							<Link to={`/foodmarts/user/food-orders/${orderId}/view`} style={btn(true)}>Track my order</Link>
							<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
								<Link to="/foodmarts/user/food-orders" style={btn(false)}>My orders</Link>
								<Link to="/foodmarts/listings" style={btn(false)}>Browse restaurants</Link>
							</div>
						</motion.div>
					</div>
				</div>
			</div>
		</div>
	);
}
