import { useEffect, useRef, useState } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import { FEE_WORD, guestComplete, isPin, nairaFromKobo, PIN_LENGTH, receiptView, shortfallKobo, walletPayErrorMessage, walletPayState } from './walletPayHelpers';
import PinBoxes from './PinBoxes';
import { useWalletPayBooking, useWalletPayEngineering, useWalletPayFood, useWalletPayInfo, useWalletPayMarketplace } from './useWalletPay';

/**
 * G1 (launch-82): pay a checkout from the AfricanShops wallet. One component for every checkout that offers it (bookings first; food, marketplace and
 * engineering reuse it with their own `onPay`). It shows the wallet and its balance, the fee as Free, asks for the transaction PIN and ends in the receipt.
 * Drawn and approved 29 Nov (Design Board: c-wallet-pay-choose, -approve, -done, -short). The server prices the order, checks the PIN and the owner, and
 * moves the money; this screen only collects the PIN and shows what happened.
 *
 * Props: reservationId (what is paid), guest ({name, phone, address}: sent with the payment, Pay stays off until all three are filled), amountKobo (what the page was told it costs, shown, never sent), onPaid(receipt), onUseCard() / onTopUp() when short.
 */
function PayFromWalletInner({ kind = 'BOOKING', reservationId, getOrder, onBusyChange, amountKobo, onPaid, onUseCard, onTopUp, guest }) {
	const info = useWalletPayInfo();
	const payStay = useWalletPayBooking();
	const payRepair = useWalletPayEngineering();
	const payFood = useWalletPayFood();
	const payMarket = useWalletPayMarketplace();
	const pay = kind === 'ENGINEERING' ? payRepair : kind === 'FOOD' ? payFood : kind === 'MARKETPLACE' ? payMarket : payStay;
	// A repair needs no guest details (the workshop already knows the customer); a stay does (the host needs them).
	const needsGuest = kind === 'BOOKING';
	const [pin, setPin] = useState('');
	const [error, setError] = useState('');
	const [receipt, setReceipt] = useState(null);
	const [working, setWorking] = useState(false);
	const alive = useRef(true);
	useEffect(() => {
		alive.current = true;

		return () => { alive.current = false; };
	}, []);
	// The page covers the whole screen while paying and until it moves on, so nothing else can be clicked.
	useEffect(() => {
		onBusyChange?.(working || receipt !== null, receipt !== null ? 'done' : 'working');
	}, [working, receipt, onBusyChange]);

	const state = info.loading ? 'LOADING' : walletPayState({ enabled: info.enabled, balanceKobo: info.balanceKobo, amountKobo });
	if (info.enabled && info.failed) {
		return (
			<div data-testid="wallet-unreadable" style={{ borderRadius: 20, padding: 16, color: '#fff', background: 'linear-gradient(135deg,#1f2937,#374151)' }}>
				<div style={{ fontWeight: 800 }}>We can’t read your wallet right now</div>
				<div style={{ fontSize: 13, opacity: 0.85, margin: '6px 0 10px' }}>Your money is safe. Try again in a moment, or pay by card.</div>
				<div style={{ display: 'grid', gridTemplateColumns: onUseCard ? '1fr 1fr' : '1fr', gap: 8 }}>
					<button type="button" onClick={info.retry} style={lightBtn(true, '#1f2937')}>Try again</button>
					{onUseCard && <button type="button" onClick={onUseCard} style={lightBtn(false)}>Pay by card</button>}
				</div>
			</div>
		);
	}
	if (state === 'UNAVAILABLE') return null; // the option simply is not offered

	const send = (cartOrder) =>
		kind === 'ENGINEERING'
			? payRepair.mutateAsync({ bookingId: reservationId, transactionPin: pin })
			: kind === 'FOOD'
				? payFood.mutateAsync({ cartSessionId: reservationId, order: cartOrder, transactionPin: pin })
				: kind === 'MARKETPLACE'
					? payMarket.mutateAsync({ cartSessionId: reservationId, order: cartOrder, transactionPin: pin })
					: payStay.mutateAsync({ reservationId, transactionPin: pin, name: guest?.name?.trim() ?? '', phone: guest?.phone?.trim() ?? '', address: guest?.address?.trim() ?? '' });

	const submit = async () => {
		setError('');
		// Food and marketplace: the page builds the same order the card Pay sends (reservationId is the cart session); the server prices it again.
		const isCart = kind === 'FOOD' || kind === 'MARKETPLACE';
		const cartOrder = isCart ? getOrder?.() : null;
		if (isCart && !cartOrder) return; // nothing to send
		setWorking(true);
		try {
			let res;
			// "Your payment was taken, we are placing your order" (503): the money is already held, so asking again only finishes the order and never debits twice.
			// Ask a few more times while the cover is up, with the PIN kept only in this call, before telling the person to look at their orders.
			for (let attempt = 0; ; attempt += 1) {
				try {
					res = await send(cartOrder);
					break;
				} catch (e) {
					if (!(isCart && e?.response?.status === 503 && attempt < 5 && alive.current)) throw e;
					await new Promise((r) => { setTimeout(r, 3000); });
				}
			}
			setPin('');
			const data = res?.data ?? res;
			setReceipt(data);
			onPaid?.(data);
		} catch (e) {
			setPin('');
			if (e?.cancelled) return; // the person closed the authenticator box: nothing happened
			setError(walletPayErrorMessage(e));
		} finally {
			if (alive.current) setWorking(false);
		}
	};

	const dropStyle = '@keyframes walletDrop{from{transform:translateY(-24px);opacity:0}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){[data-wallet-card]{animation:none!important}}';
	const card = (bg, shadow) => ({
		position: 'relative', overflow: 'hidden', borderRadius: 20, padding: 16, color: '#fff', background: bg, boxShadow: shadow,
		animation: 'walletDrop .6s cubic-bezier(.2,.9,.3,1.2)'
	});
	const pill = { display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,.18)', border: '1px solid rgba(255,255,255,.35)', borderRadius: 99, padding: '4px 11px', fontSize: 12, fontWeight: 800 };
	const strip = { display: 'grid', gridTemplateColumns: '1fr 26px 1fr', alignItems: 'center', background: 'rgba(255,255,255,.12)', borderRadius: 14, padding: '10px 12px', marginTop: 12, textAlign: 'center' };
	const small = { display: 'block', fontSize: 10.5, letterSpacing: '.06em', opacity: 0.75, fontWeight: 800 };

	// Paid: the same card turns green and shows the real before and after the server returned.
	if (receipt) {
		const v = receiptView(receipt);

		return (
			<div data-wallet-card data-testid="wallet-receipt" style={card('linear-gradient(135deg,#052e16,#166534)', '0 14px 30px rgba(20,83,45,.35)')}>
				<style>{dropStyle}</style>
				<span style={pill}>✓ Paid from your AfricanShops Wallet</span>
				<div style={{ fontSize: 20, fontWeight: 900, margin: '10px 0 2px' }}>{v.paid} paid. {WORDS[kind]?.done ?? 'Your stay is booked.'}</div>
				{v.before && v.after && (
					<div style={strip}>
						<div><small style={small}>BEFORE</small><b style={{ fontSize: 16 }}>{v.before}</b></div>
						<div style={{ fontSize: 18 }}>→</div>
						<div><small style={small}>NOW</small><b style={{ fontSize: 16 }}>{v.after}</b></div>
					</div>
				)}
				<div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 10 }}>Transaction fee: {v.fee}. {WORDS[kind]?.held ?? 'Held safely until check-out.'}</div>
			</div>
		);
	}

	if (state === 'LOADING') return <div style={{ ...card('linear-gradient(135deg,#0f172a,#1e3a5f)', 'none'), display: 'grid', placeItems: 'center', minHeight: 120 }}><CircularProgress size={22} sx={{ color: '#fff' }} /></div>;

	const short = state === 'SHORT';
	const after = Number(info.balanceKobo) - Number(amountKobo);

	// Short: one line of what is missing and two actions.
	if (short) {
		const missing = nairaFromKobo(shortfallKobo({ balanceKobo: info.balanceKobo, amountKobo }));

		return (
			<div data-wallet-card data-testid="wallet-pay" style={card('linear-gradient(135deg,#450a0a,#991b1b 70%,#ea580c 150%)', '0 18px 36px rgba(127,29,29,.4)')}>
				<style>{dropStyle}</style>
				<span style={pill}>💳 Your AfricanShops Wallet</span>
				<div style={{ fontSize: 30, fontWeight: 900, margin: '10px 0 2px', letterSpacing: -0.5 }}>{nairaFromKobo(info.balanceKobo)}</div>
				<div style={{ fontSize: 12, opacity: 0.8 }}>Your wallet balance right now</div>
				<div data-testid="wallet-short" style={{ background: 'rgba(255,255,255,.14)', borderRadius: 12, padding: '10px 12px', marginTop: 12, fontSize: 13.5, fontWeight: 700 }}>
					⚠ Short by {missing}. {WORDS[kind]?.need ?? 'This stay needs'} {nairaFromKobo(amountKobo)}.
				</div>
				<div style={{ display: 'grid', gridTemplateColumns: onTopUp && onUseCard ? '1fr 1fr' : '1fr', gap: 8, marginTop: 10 }}>
					{onTopUp && <button type="button" onClick={onTopUp} style={lightBtn(true, '#991b1b')}>Top up {missing}</button>}
					{onUseCard && <button type="button" onClick={onUseCard} style={lightBtn(false)}>Pay by card</button>}
				</div>
			</div>
		);
	}

	const ready = isPin(pin) && !pay.isLoading && !working && (!needsGuest || guestComplete(guest));

	return (
		<div data-wallet-card data-testid="wallet-pay" style={card('linear-gradient(135deg,#0f172a 0%,#1e3a5f 55%,#ea580c 140%)', '0 18px 36px rgba(15,23,42,.35)')}>
			<style>{dropStyle}</style>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
				<span style={pill}>💳 Pulled from your AfricanShops Wallet</span>
				<span style={{ background: '#16a34a', borderRadius: 99, padding: '4px 10px', fontSize: 11, fontWeight: 900, whiteSpace: 'nowrap' }}>Transaction fee: {FEE_WORD}</span>
			</div>
			<div style={{ fontSize: 30, fontWeight: 900, margin: '10px 0 2px', letterSpacing: -0.5 }}>{nairaFromKobo(info.balanceKobo)}</div>
			<div style={{ fontSize: 12, opacity: 0.8 }}>Your wallet balance right now</div>
			<div style={strip}>
				<div><small style={small}>NOW</small><b style={{ fontSize: 16 }}>{nairaFromKobo(info.balanceKobo)}</b></div>
				<div style={{ fontSize: 18 }}>→</div>
				<div><small style={small}>AFTER YOU PAY</small><b style={{ fontSize: 16 }}>{nairaFromKobo(after)}</b></div>
			</div>
			<div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 8 }}>To pay {nairaFromKobo(amountKobo)}</div>

			<div style={{ fontSize: 12, fontWeight: 700, opacity: 0.9, margin: '12px 0 6px' }}>Transaction PIN</div>
			<PinBoxes value={pin} onChange={setPin} length={PIN_LENGTH} disabled={pay.isLoading} border="rgba(255,255,255,.4)" accent="#fdba74" dark />
			{needsGuest && !guestComplete(guest) && <div style={{ color: '#fed7aa', fontSize: 13, marginTop: 8 }}>Fill in your name, phone number and address first.</div>}
			{error && <div role="alert" style={{ background: 'rgba(254,226,226,.95)', color: '#991b1b', borderRadius: 10, padding: '8px 10px', fontSize: 13, marginTop: 8, fontWeight: 700 }}>{error}</div>}
			<button type="button" onClick={submit} disabled={!ready} style={{ ...lightBtn(true, '#c2410c'), width: '100%', marginTop: 12, opacity: ready ? 1 : 0.55, cursor: ready ? 'pointer' : 'not-allowed' }}>
				{pay.isLoading || working ? 'Paying…' : `Pay ${nairaFromKobo(amountKobo)} from wallet`}
			</button>
		</div>
	);
}

const WORDS = {
	FOOD: { done: 'Your order is placed.', held: 'Held safely until your food is delivered.', need: 'This order needs' },
	MARKETPLACE: { done: 'Your order is placed.', held: 'Held safely until your items are delivered.', need: 'This order needs' }
};

const lightBtn = (primary, color = '#fff') => ({
	border: primary ? 'none' : '1.5px solid rgba(255,255,255,.7)', background: primary ? '#fff' : 'transparent', color: primary ? color : '#fff',
	borderRadius: 12, padding: '11px 12px', fontWeight: 900, fontSize: 14, cursor: 'pointer'
});

/**
 * Modal wrapper (10 Dec, founder): the wallet payment opens as a dialog like the Paystack pop-up. While it is open nothing behind it can be clicked, it cannot
 * be closed while paying, and a loading layer stays up from the moment Pay is pressed until the payment is confirmed AND the order exists (the page then moves on).
 * Pass `modal` to get it; without it the card renders inline as before (bookings, repairs).
 */
export default function PayFromWallet({ modal = false, ...rest }) {
	if (!modal) return <PayFromWalletInner {...rest} />;

	return <PayFromWalletModal {...rest} />;
}

function PayFromWalletModal(props) {
	const { amountKobo, onBusyChange } = props;
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [stage, setStage] = useState('working');
	const handleBusy = (b, st) => {
		setBusy(b);
		setStage(st ?? 'working');
		onBusyChange?.(b);
	};
	const close = () => { if (!busy) setOpen(false); };

	return (
		<>
			<button
				type="button"
				data-testid="wallet-open"
				onClick={() => setOpen(true)}
				style={{ width: '100%', border: 'none', borderRadius: 14, padding: '13px 14px', fontWeight: 900, fontSize: 15, color: '#fff', cursor: 'pointer', background: 'linear-gradient(135deg,#0f172a,#1e3a5f 60%,#ea580c 150%)' }}
			>
				Pay {nairaFromKobo(amountKobo)} from AfricanShops Wallet
			</button>
			<Dialog
				open={open}
				onClose={close}
				disableEscapeKeyDown={busy}
				fullWidth
				maxWidth="xs"
				slotProps={{ backdrop: { sx: { backdropFilter: 'blur(3px)' } } }}
				PaperProps={{ sx: { borderRadius: '22px', background: 'transparent', boxShadow: 'none', overflow: 'visible', position: 'relative' } }}
			>
				<div style={{ position: 'relative' }}>
					<PayFromWalletInner {...props} onBusyChange={handleBusy} />
					{!busy && (
						<button type="button" aria-label="Close" onClick={close} style={{ position: 'absolute', top: 10, right: 12, border: 'none', background: 'rgba(255,255,255,.2)', color: '#fff', width: 28, height: 28, borderRadius: 99, cursor: 'pointer', fontWeight: 900 }}>×</button>
					)}
					{busy && (
						<div data-testid="wallet-loading" role="status" aria-live="polite" style={{ position: 'absolute', inset: 0, borderRadius: 20, background: 'rgba(15,23,42,.88)', backdropFilter: 'blur(4px)', display: 'grid', placeItems: 'center', textAlign: 'center', color: '#fff', padding: 24 }}>
							<div>
								{stage === 'done' ? <div style={{ fontSize: 40 }}>✓</div> : <CircularProgress size={44} sx={{ color: '#fdba74' }} />}
								<div style={{ fontWeight: 900, fontSize: 17, marginTop: 14 }}>{stage === 'done' ? 'Payment confirmed' : 'Confirming your payment'}</div>
								<div style={{ fontSize: 13, opacity: 0.85, marginTop: 6 }}>{stage === 'done' ? 'Opening your order…' : 'Placing your order. Please keep this page open.'}</div>
							</div>
						</div>
					)}
				</div>
			</Dialog>
		</>
	);
}
