import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { formatCurrency } from 'src/app/main/vendors-shop/PosUtils';
import { formatStayDay } from 'src/app/utils/stayDates';
import { helpUrl } from '../../shared-help/help';
import { canCancelStay } from './cancelWindow';
import { stayMoney } from './stayMoney';
import { paidFromWallet, stayIcs, stayNights } from './stayCalendar';

const O = '#ea580c';
const O2 = '#f97316';
const LINE = '#eadfce';
const SHOWER = ['#f97316', '#ea580c', '#facc15', '#fb923c', '#f59e0b', '#15803d'];

/** The falling celebration shower (kept from the old screen, founder 8 Dec). Positions are fixed per mount so it does not jump on re-render. */
function Shower() {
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

function Check({ still }) {
	return (
		<svg viewBox="0 0 104 104" width="104" height="104" aria-hidden="true">
			<motion.circle cx="52" cy="52" r="48" fill="none" stroke={O} strokeWidth="6" strokeLinecap="round" transform="rotate(-90 52 52)" initial={{ pathLength: still ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.1 }} />
			<motion.path d="M32 54 L47 69 L74 38" fill="none" stroke={O} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: still ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.85 }} />
		</svg>
	);
}

const rise = (still, delay) => ({ initial: still ? false : { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: still ? 0 : delay } });
const card = { border: `1px solid ${LINE}`, borderRadius: 20, background: '#fff' };
const btn = (primary) => ({ display: 'block', textAlign: 'center', border: primary ? 0 : `1px solid ${LINE}`, borderRadius: 14, padding: '14px', fontWeight: 800, fontSize: 15, cursor: 'pointer', textDecoration: 'none', color: primary ? '#fff' : '#1f1a14', background: primary ? `linear-gradient(135deg, ${O2}, ${O})` : '#fff', boxShadow: primary ? '0 10px 22px rgba(234,88,12,.3)' : 'none' });

/**
 * reg-174 (approved 8 Dec): the stay-booked screen. The check draws itself, a falling celebration shower, a ticket with the dates, the reference and what was
 * paid, what happens next, and the next steps. Everything shown is already on the reservation; the platform fee is never itemised (one Transaction fee).
 */
function PaymentSuccessful({ userName = 'Guest', reservation }) {
	const still = useReducedMotion();
	const [copied, setCopied] = useState(false);
	const title = reservation?.bookingPropertyName || reservation?.listing?.title || 'Your stay';
	const money = stayMoney(reservation);
	const nights = stayNights(reservation?.startDate, reservation?.endDate);
	const wallet = paidFromWallet(reservation);
	const ref = String(reservation?.id ?? '').slice(-8).toUpperCase();
	const checkIn = formatStayDay(reservation?.startDate);
	const short = (s) => s.split(' ').slice(0, 3).join(' ');
	const inside48 = reservation?.startDate && !canCancelStay(reservation.startDate);
	const first = String(userName || 'Guest').split(' ')[0];

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(ref);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch (e) {
			/* copying is a convenience only */
		}
	};
	const download = () => {
		const blob = new Blob([stayIcs({ id: reservation?.id, title, startDate: reservation?.startDate, endDate: reservation?.endDate })], { type: 'text/calendar' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = 'my-stay.ics';
		a.click();
		URL.revokeObjectURL(a.href);
	};

	return (
		<div style={{ position: 'relative', width: '100%', maxWidth: 1060, margin: '0 auto' }}>
			{!still && <Shower />}
			<div style={{ position: 'relative', zIndex: 1, overflow: 'hidden', borderRadius: 26, background: '#fff', border: `1px solid ${LINE}`, boxShadow: '0 30px 70px rgba(124,58,10,.14)' }}>
				<div style={{ textAlign: 'center', padding: '44px 20px 26px', background: 'linear-gradient(180deg,#fff3e3,#fff)' }}>
					<div style={{ width: 104, margin: '0 auto 14px' }}><Check still={still} /></div>
					<motion.h1 {...rise(still, 1.1)} style={{ margin: 0, fontSize: 32, letterSpacing: '-.02em' }}>You&apos;re booked, {first}!</motion.h1>
					<motion.p {...rise(still, 1.25)} style={{ margin: '6px 0 0', color: '#6b6358' }}>Your stay is confirmed. We&apos;ve saved the details in your reservation.</motion.p>
					<motion.span {...rise(still, 1.4)} style={{ display: 'inline-block', marginTop: 14, padding: '7px 14px', borderRadius: 99, background: '#ecfdf3', border: '1px solid #bbf7d0', color: '#15803d', fontWeight: 800, fontSize: 13 }}>
						{wallet ? '✓ Paid from your AfricanShops wallet · Transaction fee Free' : '✓ Payment received by card'}
					</motion.span>
				</div>
				<div style={{ display: 'flex', flexWrap: 'wrap', gap: 22, padding: '8px 26px 28px' }}>
					<motion.div {...rise(still, 1.5)} style={{ ...card, flex: '1 1 340px', overflow: 'hidden' }}>
						<div style={{ height: 120, display: 'flex', alignItems: 'flex-end', padding: 14, color: '#fff', fontWeight: 800, fontSize: 18, background: `linear-gradient(135deg,#fdba74,${O} 60%,#9a3412)`, textShadow: '0 2px 10px rgba(0,0,0,.35)' }}>{title}</div>
						<div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 6, alignItems: 'center', padding: 16, textAlign: 'center' }}>
							<div><small style={{ color: '#6b6358', textTransform: 'uppercase', letterSpacing: '.08em', fontSize: 11, fontWeight: 700 }}>Check-in</small><b style={{ display: 'block', fontSize: 18 }}>{short(checkIn)}</b></div>
							<span style={{ padding: '5px 12px', borderRadius: 99, background: '#fff1e3', color: O, fontWeight: 800, fontSize: 12 }}>{nights} {nights === 1 ? 'night' : 'nights'}</span>
							<div><small style={{ color: '#6b6358', textTransform: 'uppercase', letterSpacing: '.08em', fontSize: 11, fontWeight: 700 }}>Check-out</small><b style={{ display: 'block', fontSize: 18 }}>{short(formatStayDay(reservation?.endDate))}</b></div>
						</div>
						<div style={{ borderTop: `2px dashed ${LINE}` }} />
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', gap: 10 }}>
							<div><small style={{ color: '#6b6358', textTransform: 'uppercase', letterSpacing: '.08em', fontSize: 11, fontWeight: 700 }}>Booking reference</small><code style={{ display: 'block', fontSize: 15, fontWeight: 700, letterSpacing: '.06em' }}>#{ref}</code></div>
							<button type="button" onClick={copy} style={{ border: `1px solid ${LINE}`, background: '#fff', borderRadius: 99, padding: '7px 14px', fontWeight: 800, color: O, cursor: 'pointer' }}>{copied ? 'Copied' : 'Copy'}</button>
						</div>
						<div style={{ padding: '0 16px 16px', fontSize: 14 }}>
							{[['Stay', `₦${formatCurrency(money.price)}`], ['VAT (7.5%)', `₦${formatCurrency(money.vat)}`], ['Transaction fee', money.fee > 0 ? `₦${formatCurrency(money.fee)}` : 'Free']].map(([k, v]) => (
								<div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', color: '#6b6358' }}><span>{k}</span><span>{v}</span></div>
							))}
							<div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${LINE}`, marginTop: 4, paddingTop: 9, fontWeight: 800, fontSize: 16 }}><span>Total paid</span><span>₦{formatCurrency(money.total)}</span></div>
						</div>
					</motion.div>
					<div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 14 }}>
						<motion.div {...rise(still, 1.65)} style={{ ...card, padding: 16 }}>
							<h3 style={{ margin: '0 0 10px', fontSize: 15 }}>What happens next</h3>
							{[['✓', 'Payment received', 'Held safely until your stay.', false], ['✓', 'Your host is told', 'They know your name and phone number.', false], ['3', `Check in on ${short(checkIn)}`, "Your host's contact is in your reservation.", true]].map(([d, b, s, next]) => (
								<div key={b} style={{ display: 'flex', gap: 12, padding: '8px 0' }}>
									<i style={{ flex: 'none', width: 26, height: 26, borderRadius: '50%', display: 'grid', placeItems: 'center', fontStyle: 'normal', fontSize: 13, fontWeight: 800, background: next ? '#fff7ed' : '#ecfdf3', color: next ? O : '#15803d', border: `1px solid ${next ? '#fed7aa' : '#bbf7d0'}` }}>{d}</i>
									<div><b style={{ display: 'block', fontSize: 14 }}>{b}</b><span style={{ fontSize: 13, color: '#6b6358' }}>{s}</span></div>
								</div>
							))}
						</motion.div>
						<motion.div {...rise(still, 1.75)} style={{ ...card, padding: 16, background: '#fffbeb', borderColor: '#fde68a', fontSize: 13, color: '#7c4a03' }}>
							{inside48 ? (
								<><b>Starts within 48 hours.</b> This stay cannot be cancelled in the app: you are expected to take it, so the host is not left with an empty room.</>
							) : (
								<><b>Changing plans?</b> You can cancel until 48 hours before check-in. The stay price comes back to you; the VAT and the Transaction fee are not refunded.</>
							)}
						</motion.div>
						<motion.div {...rise(still, 1.85)} style={{ display: 'grid', gap: 10 }}>
							<Link to={`/bookings/${reservation?.id}/reservation-detail`} style={btn(true)}>View my reservation</Link>
							<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
								<button type="button" onClick={download} style={btn(false)}>Add to calendar</button>
								<Link to={helpUrl('STAY', reservation?.id)} style={btn(false)}>Get help</Link>
							</div>
							<Link to="/bookings/listings" style={btn(false)}>Browse more stays</Link>
						</motion.div>
					</div>
				</div>
			</div>
		</div>
	);
}

export default PaymentSuccessful;
