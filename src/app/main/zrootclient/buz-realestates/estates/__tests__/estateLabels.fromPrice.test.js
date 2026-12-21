import { cheapest } from '../estateLabels';

describe('cheapest (reg-344): the card and the estate page agree', () => {
	it('prefers the all-in fromPrice over the unit types base price', () => {
		expect(cheapest({ fromPrice: 41040000, unitTypes: [{ priceFrom: 38000000 }] })).toBe(41040000);
	});
	it('falls back to the cheapest base price when the server sends no fromPrice', () => {
		expect(cheapest({ unitTypes: [{ priceFrom: 52000000 }, { priceFrom: 38000000 }] })).toBe(38000000);
		expect(cheapest({ fromPrice: null, unitTypes: [{ priceFrom: 38000000 }] })).toBe(38000000);
	});
	it('is null with nothing to show', () => {
		expect(cheapest({})).toBeNull();
	});
});
