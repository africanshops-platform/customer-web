import { isPin, nairaFromKobo, receiptView, shortfallKobo, walletPayErrorMessage, walletPayState } from '../walletPayHelpers';

describe('wallet pay helpers (G1)', () => {
	it('accepts only a 6 digit PIN', () => {
		expect(isPin('123456')).toBe(true);
		['12345', '1234567', '12345a', '', null, undefined, '12 456'].forEach((bad) => expect(isPin(bad)).toBe(false));
	});
	it('shows kobo as naira with kobo', () => {
		expect(nairaFromKobo(7213706)).toBe('₦72,137.06');
		expect(nairaFromKobo('0')).toBe('₦0.00');
		expect(nairaFromKobo(undefined)).toBe('₦0.00');
	});
	it('is ready, short or unavailable', () => {
		expect(walletPayState({ enabled: true, balanceKobo: '8000000', amountKobo: 7095000 })).toBe('READY');
		expect(walletPayState({ enabled: true, balanceKobo: 7095000, amountKobo: 7095000 })).toBe('READY');
		expect(walletPayState({ enabled: true, balanceKobo: '100', amountKobo: 7095000 })).toBe('SHORT');
		expect(walletPayState({ enabled: false, balanceKobo: '8000000', amountKobo: 7095000 })).toBe('UNAVAILABLE');
		expect(walletPayState({ enabled: true, balanceKobo: null, amountKobo: 7095000 })).toBe('UNAVAILABLE');
		expect(walletPayState({ enabled: true, balanceKobo: 5, amountKobo: 0 })).toBe('UNAVAILABLE');
	});
	it('says how much more is needed', () => {
		expect(shortfallKobo({ balanceKobo: 1000, amountKobo: 7095000 })).toBe(7094000);
		expect(shortfallKobo({ balanceKobo: 9000000, amountKobo: 7095000 })).toBe(0);
	});
	it('turns errors into plain sentences, never raw text', () => {
		expect(walletPayErrorMessage({ response: { status: 400, data: { message: 'Invalid PIN' } } })).toBe('Invalid PIN');
		expect(walletPayErrorMessage({ response: { status: 503, data: {} } })).toMatch(/temporarily unavailable/);
		expect(walletPayErrorMessage({ response: { status: 429 } })).toMatch(/Too many/);
		expect(walletPayErrorMessage(new Error('Network Error'))).toMatch(/Nothing was taken/);
	});
	it('the receipt shows the amount, the fee as Free, and the wallet before and after; nothing else', () => {
		const v = receiptView({ amountKobo: 7095000, feeLabel: 'Free', walletBalanceBeforeKobo: '10000000', walletBalanceAfterKobo: '2905000', reference: 'BKW-r1', escrowId: 'x', platformFeeKobo: 1 });
		expect(v).toEqual({ paid: '₦70,950.00', fee: 'Free', before: '₦100,000.00', after: '₦29,050.00', reference: 'BKW-r1' });
		expect(receiptView({ amountKobo: 5 }).before).toBeNull();
	});
});
