/**
 * G1 (launch-82): the pure rules of the Pay-from-wallet screen, shared by every checkout that offers it (bookings first). No React here, so they are tested as a table.
 * The server decides everything that matters (price, balance, PIN, limits); these only keep the screen honest and plain.
 */
export const PIN_LENGTH = 6;
export const FEE_WORD = 'Free';

export const isPin = (value) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(String(value ?? ''));

/** Kobo as a naira string, always with kobo so a figure never looks rounded. */
export function nairaFromKobo(kobo) {
	const n = Number(kobo);
	if (!Number.isFinite(n)) return '₦0.00';

	return `₦${(n / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** What the screen is: ready to pay, short of money, or not available at all. */
export function walletPayState({ enabled, balanceKobo, amountKobo }) {
	if (!enabled) return 'UNAVAILABLE';
	if (balanceKobo == null || balanceKobo === '') return 'UNAVAILABLE'; // balance not known: do not offer
	const balance = Number(balanceKobo);
	const amount = Number(amountKobo);
	if (!Number.isFinite(balance) || !Number.isFinite(amount) || amount <= 0) return 'UNAVAILABLE';

	return balance >= amount ? 'READY' : 'SHORT';
}

/** How much more is needed, in kobo (0 when enough). */
export const shortfallKobo = ({ balanceKobo, amountKobo }) => Math.max(0, Number(amountKobo) - Number(balanceKobo));

/** A plain sentence for a failed payment, never raw HTTP text. */
export function walletPayErrorMessage(error) {
	const status = error?.response?.status;
	const message = error?.response?.data?.message;
	const text = Array.isArray(message) ? message.join('. ') : message;
	if (status === 503) return typeof text === 'string' && text ? text : 'Payments are temporarily unavailable. Please try again in a moment.';
	if (status === 429) return 'Too many tries. Wait a few minutes and try again.';
	if (typeof text === 'string' && text) return text;

	return 'We could not complete the payment. Nothing was taken. Please try again.';
}

/** What to show after a payment: the fee is the word Free; the wallet before and after when the server sent them. Nothing else about the money is shown. */
export function receiptView(receipt) {
	return {
		paid: nairaFromKobo(receipt?.amountKobo),
		fee: receipt?.feeLabel || FEE_WORD,
		before: receipt?.walletBalanceBeforeKobo != null ? nairaFromKobo(receipt.walletBalanceBeforeKobo) : null,
		after: receipt?.walletBalanceAfterKobo != null ? nairaFromKobo(receipt.walletBalanceAfterKobo) : null,
		reference: receipt?.reference ?? null
	};
}

/** The host needs the guest's contact on a wallet-paid stay too; Pay stays off until all three are filled. */
export const guestComplete = (g) => !!g && [g.name, g.phone, g.address].every((v) => typeof v === 'string' && v.trim().length > 0);
