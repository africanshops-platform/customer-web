import { overLimitMessage } from '../overLimit';

describe('overLimitMessage', () => {
	const limits = { perTransactionLimitKobo: 1_000_000, dailyTransferLimitKobo: null, defaultDailyLimitKobo: 10_000_000 };

	it('says the one-payment limit first, then the daily limit, and nothing when within both', () => {
		expect(overLimitMessage(limits, 150000)).toContain('limit for one payment');
		expect(overLimitMessage({ ...limits, perTransactionLimitKobo: null }, 150000)).toContain('daily limit');
		expect(overLimitMessage(limits, 10000)).toBe('');
	});

	it('says nothing while the limits are unknown (the server still enforces them)', () => {
		expect(overLimitMessage(null, 150000)).toBe('');
	});
});
