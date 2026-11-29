/** Why an amount is already over the account's own limit, so the screen says so before asking for the PIN. Empty when it is not. */
export function overLimitMessage(limits, amountNaira) {
	const kobo = Math.round(Number(amountNaira) * 100);
	const naira = (k) => `₦${(k / 100).toLocaleString('en-NG')}`;
	const perTx = limits?.perTransactionLimitKobo;
	const daily = limits?.dailyTransferLimitKobo ?? limits?.defaultDailyLimitKobo;

	if (perTx != null && kobo > perTx) return `Above your ${naira(perTx)} limit for one payment. Change it in Settings.`;

	if (daily != null && kobo > daily) return `Above your ${naira(daily)} daily limit. Change it in Settings.`;

	return '';
}
