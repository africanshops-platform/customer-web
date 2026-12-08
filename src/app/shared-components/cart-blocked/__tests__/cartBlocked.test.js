import { kindOf, onCartBlocked, showCartBlocked } from '../cartBlocked';

describe('cart blocked reasons (market and food)', () => {
	it('marketplace reasons are unchanged', () => {
		expect(kindOf('Your cart has items from a different market')).toBe('place');
		expect(kindOf('Only 3 in stock')).toBe('stock');
		expect(kindOf('This product is not available')).toBe('unavailable');
	});
	it('food reasons: sold out, only N left, not available, another restaurant', () => {
		expect(kindOf('This dish is sold out.')).toBe('stock');
		expect(kindOf('Only 4 left, and you already have 3 in your cart.')).toBe('stock');
		expect(kindOf('This dish is not available to order right now.')).toBe('unavailable');
		expect(kindOf('Your cart already has items from another FoodMart. Please clear your cart.')).toBe('restaurant');
	});
	it('a food refusal carries the food cart link; a market one the marketplace link', () => {
		const seen = [];
		const off = onCartBlocked((d) => seen.push(d));
		showCartBlocked({ response: { status: 409, data: { message: 'This dish is sold out.' } } }, { cart: 'food' });
		showCartBlocked({ response: { status: 409, data: { message: 'Only 1 in stock' } } });
		off();
		expect(seen[0]).toMatchObject({ cart: 'food', cartUrl: '/foodmarts/review-food-cart', kind: 'stock' });
		expect(seen[1]).toMatchObject({ cart: 'market', cartUrl: '/marketplace/cart' });
	});
});
