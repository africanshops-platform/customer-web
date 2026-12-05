/**
 * Every service the home search can look in (reg-108). A new service is one entry here.
 * `near`: its list page has the shared near-me filter, so a typed place or "my location" narrows the results there.
 * `hint: null`: its page takes no words yet.
 */
export const SEARCHES = [
	{ name: 'All', to: '/search', hint: 'Search everything: food, goods, stays, property', near: true },
	{ name: 'Stays', to: '/bookings/listings', hint: 'Search stays by name', near: true },
	{ name: 'Marketplace', to: '/marketplace/shop', hint: 'Rice, yam, phone charger...', near: false },
	{ name: 'Food', to: '/foodmarts/listings', hint: 'Search restaurants and kitchens', near: true },
	{ name: 'Real estate', to: '/realestate/listings', hint: 'Land, flat, house...', near: true },
	{ name: 'Engineering', to: '/engineering/find-shops', hint: null, near: false }
];

/** The list page address for a search. `place` is { lat, lng, label } or null. */
export function searchTarget(search, text, place = null) {
	const params = [];
	if (search.hint && text.trim()) params.push(`q=${encodeURIComponent(text.trim())}`);
	if (search.near && place) {
		params.push(`lat=${place.lat}`, `lng=${place.lng}`, `place=${encodeURIComponent(place.label)}`);
	}
	return params.length ? `${search.to}?${params.join('&')}` : search.to;
}
