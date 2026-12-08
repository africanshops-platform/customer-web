import { canCancelStay } from '../cancelWindow';

describe('cancel window: more than 2 Lagos calendar days to check-in', () => {
	const now = new Date('2026-12-08T12:00:00Z');
	it('is closed today, tomorrow and in 2 days; open from 3 days', () => {
		expect(canCancelStay('2026-12-08T00:00:00Z', now)).toBe(false);
		expect(canCancelStay('2026-12-09T00:00:00Z', now)).toBe(false);
		expect(canCancelStay('2026-12-10T00:00:00Z', now)).toBe(false);
		expect(canCancelStay('2026-12-11T00:00:00Z', now)).toBe(true);
	});
	it('counts in Lagos time: 23:30 UTC on the 7th is already the 8th in Lagos', () => {
		expect(canCancelStay('2026-12-11T00:00:00Z', new Date('2026-12-08T23:30:00Z'))).toBe(false);
		expect(canCancelStay('2026-12-11T00:00:00Z', new Date('2026-12-08T22:30:00Z'))).toBe(true);
	});
	it('no date: not open', () => expect(canCancelStay(null, now)).toBe(false));
});
