import { homeFacts, factsLine } from '../homeFacts';

describe('homeFacts (RE-0: land shows no room counts)', () => {
	it('shows rooms, baths and size for a house', () => {
		const h = { roomCount: 3, bathroomCount: 3, sittingroomCount: 1, sqmArea: 165 };
		expect(homeFacts(h).map((f) => f.caption)).toEqual(['bedrooms', 'bathrooms', 'sitting rooms', 'm²']);
		expect(factsLine(h)).toBe('🛏 3 · 🛁 3 · 🛋 1 · 📏 165 m²');
	});
	it('shows nothing invented for a plot of land', () => {
		const land = { roomCount: 0, bathroomCount: 0, sittingroomCount: 0 };
		expect(homeFacts(land)).toEqual([]);
		expect(factsLine(land)).toBe('');
	});
	it('shows only the plot size for land that has one', () => {
		expect(factsLine({ roomCount: 0, sqmArea: '600' })).toBe('📏 600 m²');
	});
	it('copes with a missing listing', () => {
		expect(homeFacts()).toEqual([]);
	});
});
