import { productQuery, shopPins } from '../marketQuery';

describe('market page', () => {
	it('asks only for this market, with the chosen filters', () => {
		expect(productQuery('M1', { q: 'rice', category: '', min: '100', max: '', limit: 24 })).toEqual({ market: 'M1', limit: 24, offset: 0, name: 'rice', minPrice: '100' });
	});

	it('pins the market and shops with their own location only', () => {
		const pins = shopPins({ id: 'M1', name: 'Market', latitude: '9', longitude: '7' }, [
			{ id: 'a', name: 'Own', latitude: '9.1', longitude: '7.1' },
			{ id: 'b', name: 'Borrowed', latitude: '9', longitude: '7', locationFromMarket: true }
		]);
		expect(pins.map((p) => p.key)).toEqual(['market-M1', 'shop-a']);
	});
});
