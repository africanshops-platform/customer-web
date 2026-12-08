import { useState } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import { FEE_WORD, guestComplete, isPin, nairaFromKobo, PIN_LENGTH, receiptView, shortfallKobo, walletPayErrorMessage, walletPayState } from './walletPayHelpers';
import { useWalletPayBooking, useWalletPayInfo } from './useWalletPay';

const TOKENS = {
	card: '#ffffff', border: '#e5e7eb', text: '#111827', soft: '#4b5563', muted: '#6b7280', accent: '#ea580c', accentSoft: '#fff7ed',
	good: '#15803d', goodSoft: '#f0fdf4', bad: '#b91c1c', badSoft: '#fef2f2'
};

/**
 * G1 (launch-82): pay a checkout from the AfricanShops wallet. One component for every checkout that offers it (bookings first; food, marketplace and
 * engineering reuse it with their own `onPay`). It shows the wallet and its balance, the fee as Free, asks for the transaction PIN and ends in the receipt.
 * Drawn and approved 29 Nov (Design Board: c-wallet-pay-choose, -approve, -done, -short). The server prices the order, checks the PIN and the owner, and
 * moves the money; this screen only collects the PIN and shows what happened.
 *
 * Props: reservationId (what is paid), guest ({name, phone, address}: sent with the payment, Pay stays off until all three are filled), amountKobo (what the page was told it costs, shown, never sent), onPaid(receipt), onUseCard() / onTopUp() when short.
 */
export default function PayFromWallet({ reservationId, amountKobo, onPaid, onUseCard, onTopUp, guest, tokens = TOKENS }) {
	const info = useWalletPayInfo();
	const pay = useWalletPayBooking();
	const [pin, setPin] = useState('');
	const [error, setError] = useState('');
	const [receipt, setReceipt] = useState(null);

	const state = info.loading ? 'LOADING' : walletPayState({ enabled: info.enabled, balanceKobo: info.balanceKobo, amountKobo });
	if (state === 'UNAVAILABLE') return null; // the option simply is not offered

	const submit = async () => {
		setError('');
		try {
			const res = await pay.mutateAsync({ reservationId, transactionPin: pin, name: guest?.name?.trim() ?? '', phone: guest?.phone?.trim() ?? '', address: guest?.address?.trim() ?? '' });
			setPin('');
			const data = res?.data ?? res;
			setReceipt(data);
			onPaid?.(data);
		} catch (e) {
			setPin('');
			if (e?.cancelled) return; // the person closed the authenticator box: nothing happened
			setError(walletPayErrorMessage(e));
		}
	};

	const box = { background: tokens.card, border: `1px solid ${tokens.border}`, borderRadius: 18, padding: 16, color: tokens.text };

	if (receipt) {
		const v = receiptView(receipt);

		return (
			<div style={{ ...box, background: tokens.goodSoft, borderColor: tokens.good }} data-testid="wallet-receipt">
				<div style={{ fontWeight: 800, fontSize: 18, color: tokens.good }}>Paid from your wallet</div>
				<Row label="Amount paid" value={v.paid} bold />
				<Row label="Transaction fee" value={v.fee} />
				{v.before && <Row label="Wallet before" value={v.before} />}
				{v.after && <Row label="Wallet after" value={v.after} />}
			</div>
		);
	}

	if (state === 'LOADING') return <div style={box}><CircularProgress size={20} /></div>;

	const short = state === 'SHORT';

	return (
		<div style={box} data-testid="wallet-pay">
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
				<div style={{ fontWeight: 800, fontSize: 16 }}>AfricanShops Wallet</div>
				<span style={{ background: tokens.goodSoft, color: tokens.good, borderRadius: 99, padding: '2px 10px', fontSize: 12, fontWeight: 800 }}>Transaction fee: {FEE_WORD}</span>
			</div>
			<Row label="Wallet balance" value={nairaFromKobo(info.balanceKobo)} />
			<Row label="To pay" value={nairaFromKobo(amountKobo)} bold />

			{short ? (
				<div style={{ background: tokens.badSoft, color: tokens.bad, borderRadius: 12, padding: 12, marginTop: 10 }} data-testid="wallet-short">
					<div style={{ fontWeight: 800 }}>Not enough in your wallet</div>
					<div style={{ fontSize: 13, marginTop: 2 }}>You need {nairaFromKobo(shortfallKobo({ balanceKobo: info.balanceKobo, amountKobo }))} more.</div>
					<div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
						{onTopUp && <button type="button" onClick={onTopUp} style={btn(tokens, true)}>Top up by bank transfer</button>}
						{onUseCard && <button type="button" onClick={onUseCard} style={btn(tokens, false)}>Pay by card</button>}
					</div>
				</div>
			) : (
				<>
					<label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: tokens.soft, margin: '12px 0 4px' }} htmlFor="wallet-pin">Transaction PIN</label>
					<input
						id="wallet-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={PIN_LENGTH} value={pin}
						onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))}
						placeholder={'•'.repeat(PIN_LENGTH)}
						style={{ width: '100%', boxSizing: 'border-box', padding: '12px 14px', fontSize: 18, letterSpacing: 6, borderRadius: 12, border: `1px solid ${tokens.border}` }}
					/>
					{!guestComplete(guest) && <div style={{ color: '#92400e', fontSize: 13, marginTop: 8 }}>Fill in your name, phone number and address above first.</div>}
					{error && <div role="alert" style={{ color: tokens.bad, fontSize: 13, marginTop: 8 }}>{error}</div>}
					<button type="button" onClick={submit} disabled={!isPin(pin) || pay.isLoading || !guestComplete(guest)} style={{ ...btn(tokens, true), width: '100%', marginTop: 12, opacity: !isPin(pin) || pay.isLoading || !guestComplete(guest) ? 0.6 : 1 }}>
						{pay.isLoading ? 'Paying…' : `Pay ${nairaFromKobo(amountKobo)} from wallet`}
					</button>
				</>
			)}
		</div>
	);
}

function Row({ label, value, bold }) {
	return (
		<div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 14, fontWeight: bold ? 800 : 600 }}>
			<span style={{ color: '#4b5563' }}>{label}</span>
			<span>{value}</span>
		</div>
	);
}

const btn = (t, primary) => ({
	border: primary ? 'none' : `1.5px solid ${t.accent}`, background: primary ? t.accent : '#fff', color: primary ? '#fff' : t.accent,
	borderRadius: 99, padding: '11px 16px', fontWeight: 800, fontSize: 14, cursor: 'pointer'
});
