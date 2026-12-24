import { motion, AnimatePresence } from 'framer-motion';
import { nairaFromKobo, shortfallKobo, walletPayState, FEE_WORD } from './wallet-pay/walletPayHelpers';
import { useWalletPayInfo } from './wallet-pay/useWalletPay';

/**
 * reg-170 (founder, 10 Dec 2026): the ways to pay live in the order summary, next to the total, and each one says what THAT way costs the person:
 * the wallet is the cart with no Transaction fee, the card is the cart plus the fee. The chosen way opens its own Pay area under the list (the parent renders it).
 * The server still decides everything (price, balance, PIN, limits); this only shows and picks.
 *
 * Props: options (from usePaymentOptions: {keycode, type, available, note}), selected, onSelect, cartKobo (what the cart costs), cardFeeKobo (the card's Transaction fee).
 */
export default function PaymentChoice({ options = [], selected, onSelect, cartKobo, cardFeeKobo = 0 }) {
	const wallet = useWalletPayInfo();
	const walletState = wallet.loading ? 'LOADING' : walletPayState({ enabled: wallet.enabled, balanceKobo: wallet.balanceKobo, amountKobo: cartKobo });
	const card = options.find((o) => o.keycode === 'PAYSTACK');
	const soon = options.filter((o) => o.keycode !== 'PAYSTACK' && o.keycode !== 'WALLET' && !o.available);
	const cardTotal = Number(cartKobo) + Number(cardFeeKobo || 0);
	const walletOffered = walletState === 'READY' || walletState === 'SHORT';

	const rows = [
		// a built way to pay never disappears: when the wallet cannot be read it stays on the list, greyed, saying why
		!walletOffered && !wallet.off && {
			code: 'WALLET',
			icon: '👛',
			title: 'AfricanShops Wallet',
			pay: nairaFromKobo(cartKobo),
			chips: [],
			line: wallet.loading ? 'Checking your wallet…' : 'Temporarily unavailable. We will check again shortly.',
			disabled: true,
			tone: 'light'
		},
		walletOffered && {
			code: 'WALLET',
			icon: '👛',
			title: 'AfricanShops Wallet',
			pay: nairaFromKobo(cartKobo),
			chips: [{ text: `Transaction fee: ${FEE_WORD}`, tone: 'green' }, ...(Number(cardFeeKobo) > 0 && walletState === 'READY' ? [{ text: `Saves ${nairaFromKobo(cardFeeKobo)}`, tone: 'orange' }] : [])],
			line: walletState === 'READY' ? `Balance ${nairaFromKobo(wallet.balanceKobo)} → ${nairaFromKobo(Number(wallet.balanceKobo) - Number(cartKobo))} after you pay` : `Balance ${nairaFromKobo(wallet.balanceKobo)}: short by ${nairaFromKobo(shortfallKobo({ balanceKobo: wallet.balanceKobo, amountKobo: cartKobo }))}`,
			disabled: walletState === 'SHORT',
			tone: walletState === 'SHORT' ? 'red' : 'dark'
		},
		card && {
			code: 'PAYSTACK',
			icon: '💳',
			title: 'Pay with Paystack',
			pay: nairaFromKobo(cardTotal),
			disabled: !card.available,
			chips: Number(cardFeeKobo) > 0 ? [{ text: `Includes ${nairaFromKobo(cardFeeKobo)} Transaction fee`, tone: 'gray' }] : [],
			line: card.available ? 'Fast and secure, through Paystack' : (card.note ?? 'Temporarily unavailable'),
			tone: 'light'
		}
	].filter(Boolean);

	const chip = { green: ['#dcfce7', '#166534'], orange: ['#ffedd5', '#c2410c'], gray: ['#f3f4f6', '#4b5563'], red: ['#fee2e2', '#991b1b'] };

	return (
		<div data-testid="payment-choice" style={{ marginTop: 12 }}>
			<div style={{ fontWeight: 800, fontSize: 13, color: '#1f2937', marginBottom: 8 }}>How would you like to pay?</div>
			{rows.length === 0 && <div style={{ fontSize: 13, color: '#b91c1c', fontWeight: 700 }}>Payments are temporarily unavailable. Please try again later.</div>}
			<div style={{ display: 'grid', gap: 8 }}>
				{rows.map((r, i) => {
					const on = selected === r.code;

					return (
						<motion.button
							key={r.code}
							type="button"
							role="radio"
							aria-checked={on}
							disabled={r.disabled}
							onClick={() => onSelect(r.code)}
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: r.disabled ? 0.65 : 1, y: 0 }}
							transition={{ delay: i * 0.08, duration: 0.3 }}
							whileHover={r.disabled ? undefined : { scale: 1.015 }}
							whileTap={r.disabled ? undefined : { scale: 0.985 }}
							style={{
								textAlign: 'left', borderRadius: 16, padding: '12px 14px', cursor: r.disabled ? 'not-allowed' : 'pointer', width: '100%',
								border: on ? '2px solid #ea580c' : '2px solid #e5e7eb',
								background: on ? (r.tone === 'dark' ? 'linear-gradient(135deg,#0f172a 0%,#1e3a5f 60%,#ea580c 160%)' : 'linear-gradient(135deg,#fff7ed,#ffedd5)') : '#fff',
								color: on && r.tone === 'dark' ? '#fff' : '#1f2937',
								boxShadow: on ? '0 10px 24px rgba(234,88,12,.25)' : 'none'
							}}
						>
							<div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
								<span style={{ fontSize: 22 }}>{r.icon}</span>
								<div style={{ flex: 1, minWidth: 0 }}>
									<div style={{ fontWeight: 800, fontSize: 14 }}>{r.title}</div>
									<div style={{ fontSize: 11.5, opacity: 0.8, marginTop: 1 }}>{r.line}</div>
								</div>
								<div style={{ textAlign: 'right' }}>
									<div style={{ fontSize: 10, fontWeight: 800, opacity: 0.7, letterSpacing: '.06em' }}>YOU PAY</div>
									<motion.div key={r.pay} initial={{ scale: 1.15 }} animate={{ scale: 1 }} style={{ fontWeight: 900, fontSize: 16 }}>{r.pay}</motion.div>
								</div>
								<span aria-hidden style={{ width: 20, height: 20, borderRadius: 99, border: on ? '6px solid #ea580c' : '2px solid #d1d5db', background: '#fff', flexShrink: 0 }} />
							</div>
							{r.chips.length > 0 && (
								<div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
									{r.chips.map((c) => (
										<span key={c.text} style={{ background: chip[c.tone][0], color: chip[c.tone][1], borderRadius: 99, padding: '2px 9px', fontSize: 11, fontWeight: 800 }}>{c.text}</span>
									))}
								</div>
							)}
						</motion.button>
					);
				})}
				{soon.map((o) => (
					<div key={o.keycode} aria-disabled style={{ opacity: 0.45, filter: 'grayscale(1)', borderRadius: 16, padding: '10px 14px', border: '2px solid #e5e7eb', fontSize: 13, fontWeight: 700, color: '#4b5563' }}>
						{o.type} <span style={{ background: '#e5e7eb', borderRadius: 99, padding: '1px 8px', fontSize: 11, marginLeft: 6 }}>{o.note ?? 'Coming soon'}</span>
					</div>
				))}
			</div>
			<AnimatePresence>
				{!selected && rows.length > 0 && (
					<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ fontSize: 12, color: '#b91c1c', fontWeight: 700, marginTop: 8 }}>
						Pick a way to pay to continue.
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
