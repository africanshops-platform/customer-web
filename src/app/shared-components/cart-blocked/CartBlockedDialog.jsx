import { useEffect, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { onCartBlocked } from './cartBlocked';

const COPY = {
	place: {
		title: 'This one is from a different place',
		lead: 'To keep delivery simple, one cart holds items from one place at a time.',
		tips: ['Finish or clear your current cart, then add this item.', 'Or keep shopping from the place your cart is already in.']
	},
	stock: {
		title: 'Not enough in stock',
		lead: 'The seller does not have that many left.',
		tips: ['Lower the quantity in your cart.', 'Or check back soon: sellers restock often.']
	},
	unavailable: {
		title: 'This item is not available right now',
		lead: 'The seller has paused it, so it cannot be bought at the moment.',
		tips: ['Browse similar items from other sellers.', 'Come back later: it may return.']
	},
	other: {
		title: 'We could not add this to your cart',
		lead: 'Nothing was added and nothing was charged.',
		tips: ['Try once more in a moment.', 'If it keeps happening, tell support.']
	}
};

/** Two market stalls, a dashed barrier between them and a cart that stops at it. Draws itself in. */
function PlaceArt({ reduce }) {
	const draw = (delay) =>
		reduce ? {} : { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { delay, duration: 0.7 } };

	return (
		<svg viewBox="0 0 320 150" width="100%" height="150" role="img" aria-label="A cart stopped between two markets">
			<rect x="0" y="0" width="320" height="150" rx="18" fill="#fff7ed" />
			<circle cx="160" cy="150" r="120" fill="#ffedd5" />
			{/* left stall: where the cart is */}
			<g>
				<rect x="22" y="70" width="70" height="52" rx="6" fill="#fdba74" />
				<path d="M16 72l10-26h62l10 26z" fill="#ea580c" />
				<path d="M16 72c0 8 8 10 13 10s11-2 11-10c0 8 6 10 11 10s11-2 11-10c0 8 6 10 11 10s11-2 11-10" fill="none" stroke="#fff" strokeWidth="3" />
				<rect x="48" y="92" width="18" height="30" rx="3" fill="#c2410c" />
				<text x="57" y="140" textAnchor="middle" fontSize="10" fontWeight="800" fill="#9a3412">Your cart</text>
			</g>
			{/* right stall: where the new item lives */}
			<g>
				<rect x="228" y="70" width="70" height="52" rx="6" fill="#e7e5e4" />
				<path d="M222 72l10-26h62l10 26z" fill="#78716c" />
				<path d="M222 72c0 8 8 10 13 10s11-2 11-10c0 8 6 10 11 10s11-2 11-10c0 8 6 10 11 10s11-2 11-10" fill="none" stroke="#fff" strokeWidth="3" />
				<rect x="254" y="92" width="18" height="30" rx="3" fill="#57534e" />
				<text x="263" y="140" textAnchor="middle" fontSize="10" fontWeight="800" fill="#57534e">This item</text>
			</g>
			{/* the road and the barrier */}
			<motion.path d="M96 112H224" stroke="#a8a29e" strokeWidth="3" strokeDasharray="6 7" fill="none" {...draw(0.2)} />
			<motion.g
				initial={reduce ? false : { y: -16, opacity: 0 }}
				animate={{ y: 0, opacity: 1 }}
				transition={{ delay: 0.7, type: 'spring', stiffness: 320, damping: 16 }}
			>
				<rect x="157" y="64" width="6" height="50" rx="2" fill="#78716c" />
				<circle cx="160" cy="58" r="17" fill="#dc2626" />
				<rect x="150" y="55" width="20" height="6" rx="3" fill="#fff" />
			</motion.g>
			{/* the cart rolls to the barrier and stops */}
			<motion.g
				initial={reduce ? false : { x: -40 }}
				animate={{ x: 0 }}
				transition={{ delay: 0.15, duration: 0.7, ease: 'easeOut' }}
			>
				<path d="M108 92h8l5 18h22l5-14h-34" fill="#ea580c" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
				<circle cx="124" cy="118" r="3.5" fill="#1c1917" />
				<circle cx="138" cy="118" r="3.5" fill="#1c1917" />
			</motion.g>
		</svg>
	);
}

function GenericArt({ kind }) {
	const icon = { stock: '📦', unavailable: '🛍️', other: '⚠️' }[kind] || '⚠️';

	return (
		<div
			className="flex items-center justify-center rounded-2xl"
			style={{ height: 150, background: 'linear-gradient(135deg,#fff7ed,#ffedd5)', fontSize: 64 }}
			aria-hidden="true"
		>
			{icon}
		</div>
	);
}

/** Opens when an add to cart is refused: a picture, the reason in plain words, what to do next. Mounted once at the app root. */
export default function CartBlockedDialog() {
	const reduce = useReducedMotion();
	const [info, setInfo] = useState(null);

	useEffect(() => onCartBlocked(setInfo), []);

	const copy = COPY[info?.kind] || COPY.other;
	const close = () => setInfo(null);

	return (
		<Dialog
			open={Boolean(info)}
			onClose={close}
			maxWidth="xs"
			fullWidth
			PaperProps={{ sx: { borderRadius: '24px', overflow: 'hidden' } }}
		>
			<AnimatePresence>
				{info && (
					<motion.div
						initial={reduce ? false : { opacity: 0, y: 18 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ type: 'spring', stiffness: 300, damping: 24 }}
						style={{ padding: 20 }}
					>
						{info.kind === 'place' ? <PlaceArt reduce={reduce} /> : <GenericArt kind={info.kind} />}

						<h2 style={{ margin: '16px 0 4px', fontSize: 20, fontWeight: 900, color: '#1c1917' }}>{copy.title}</h2>
						<p style={{ margin: 0, color: '#57534e', fontSize: 14 }}>{copy.lead}</p>

						<div
							style={{
								margin: '14px 0',
								padding: '10px 12px',
								borderRadius: 14,
								background: '#fff7ed',
								border: '1px solid #fed7aa',
								color: '#7c2d12',
								fontSize: 13.5,
								fontWeight: 600
							}}
						>
							{info.reason}
						</div>

						<ul style={{ margin: '0 0 16px', paddingLeft: 18, color: '#44403c', fontSize: 13.5, lineHeight: 1.6 }}>
							{copy.tips.map((t) => (
								<li key={t}>{t}</li>
							))}
						</ul>

						<div style={{ display: 'flex', gap: 10 }}>
							<button
								type="button"
								onClick={close}
								style={{ flex: 1, minHeight: 44, borderRadius: 99, border: '1.5px solid #ea580c', color: '#c2410c', background: '#fff', fontWeight: 800 }}
							>
								Keep browsing
							</button>
							{info.kind !== 'unavailable' && (
								<a
									href="/marketplace/cart"
									style={{
										flex: 1,
										minHeight: 44,
										display: 'inline-flex',
										alignItems: 'center',
										justifyContent: 'center',
										borderRadius: 99,
										color: '#fff',
										fontWeight: 800,
										textDecoration: 'none',
										background: 'linear-gradient(135deg,#fb923c,#ea580c 55%,#c2410c)',
										boxShadow: '0 6px 16px rgba(234,88,12,.32)'
									}}
								>
									View my cart
								</a>
							)}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</Dialog>
	);
}
