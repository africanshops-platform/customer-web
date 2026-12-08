import { paidFromWallet, stayIcs, stayNights } from '../stayCalendar';

describe('stay calendar helpers', () => {
	it('makes an all-day ics with Lagos dates', () => {
		const ics = stayIcs({ id: 'abc', title: 'Reens, Apartment', startDate: '2026-12-10T00:00:00Z', endDate: '2026-12-11T00:00:00Z', address: 'R32B; Abuja' });
		expect(ics).toContain('DTSTART;VALUE=DATE:20261210');
		expect(ics).toContain('DTEND;VALUE=DATE:20261211');
		expect(ics).toContain('SUMMARY:Your stay: Reens\\, Apartment');
		expect(ics).toContain('LOCATION:R32B\\; Abuja');
	});
	it('counts nights, at least one', () => {
		expect(stayNights('2026-12-10T00:00:00Z', '2026-12-13T00:00:00Z')).toBe(3);
		expect(stayNights('2026-12-10T00:00:00Z', '2026-12-10T00:00:00Z')).toBe(1);
	});
	it('wallet reference starts BKW-', () => {
		expect(paidFromWallet({ paymentResult: { reference: 'BKW-1' } })).toBe(true);
		expect(paidFromWallet({ paymentResult: { reference: 'BK-1' } })).toBe(false);
		expect(paidFromWallet({})).toBe(false);
	});
});
