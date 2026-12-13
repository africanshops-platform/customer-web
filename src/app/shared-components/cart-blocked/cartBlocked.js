// A tiny broker: any add-to-cart failure calls showCartBlocked(error); the one CartBlockedDialog at the app root listens and opens.
const listeners = new Set();

export const onCartBlocked = (fn) => {
	listeners.add(fn);

	return () => listeners.delete(fn);
};

/** The reason text the server sent, from the shapes the API can answer with. */
export function reasonFrom(error) {
	const data = error?.response?.data;
	const m = Array.isArray(data?.message) ? data.message.join(' ') : data?.message || data?.error?.message || (typeof data?.error === 'string' ? data.error : '');

	if (m) return String(m);
	if (!error?.response) return 'We could not reach the server. Check your connection and try again.';

	return 'Something went wrong while adding this to your cart. Please try again.';
}

/** Which picture and heading fit the reason. */
export function kindOf(reason) {
	if (/different (market|lga|state|country)/i.test(reason)) return 'place';
	if (/another (foodmart|restaurant)/i.test(reason)) return 'restaurant';
	if (/in stock|out of stock|sold out|only \d+/i.test(reason)) return 'stock';
	if (/not available|unavailable|published|suspended|blocked/i.test(reason)) return 'unavailable';

	return 'other';
}

/** `cart: 'food'` words the pop-up for food and links to the food cart. */
export const showCartBlocked = (error, { cart = 'market' } = {}) => {
	const reason = reasonFrom(error);
	// The server names the level the admin's cart rule is set to: market, LGA, state or country
	const word = reason.match(/different (market|lga|state|country)/i)?.[1]?.toLowerCase() || 'market';
	const level = word === 'lga' ? 'LGA' : word;
	const detail = { reason, kind: kindOf(reason), level, status: error?.response?.status, cart, cartUrl: cart === 'food' ? '/foodmarts/review-food-cart' : '/marketplace/cart' };

	listeners.forEach((fn) => fn(detail));
};
