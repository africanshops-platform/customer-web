import {
	getAllBookingsPropertyApi,
	getAllEstatessPropertyApi,
	getAllFoodMarts,
	getAllProducts,
	searchMarketsApi,
	searchShopsApi
} from 'app/configs/data/client/RepositoryClient';

const naira = (n) => (Number(n) > 0 ? `₦${Number(n).toLocaleString('en-NG')}` : '');

export function imageOf(item) {
	const first = [item?.imageSrc, item?.imageSrcs?.[0], item?.imageLinks?.[0], item?.listingImages?.[0]]
		.map((x) => (typeof x === 'string' ? x : x?.url || x?.secure_url || x?.src))
		.find(Boolean);
	return first || null;
}

/**
 * One entry per service on the combined results page (reg-108). A new service is one entry here.
 * `near` services take lat/lng/radiusKm and answer nearest first; Marketplace is narrowed by state, local government and market.
 */
export const SECTIONS = [
	{
		key: 'shops',
		name: 'Merchants',
		icon: '🏬',
		near: true,
		directory: true,
		fetch: searchShopsApi,
		list: 'shops',
		card: (x) => ({ title: x.name, sub: x.about || x.address, price: '', badge: x.verified ? '✔ Verified' : '', to: `/marketplace/store/${x.id}/view` })
	},
	{
		key: 'markets',
		name: 'Markets',
		icon: '🏪',
		near: true,
		directory: true,
		fetch: searchMarketsApi,
		list: 'markets',
		card: (x) => ({ title: x.name, sub: x.address, price: '', to: `/marketplace/market/${x.id}` })
	},
	{
		key: 'food',
		name: 'Food',
		icon: '🍲',
		near: true,
		fetch: getAllFoodMarts,
		words: 'title',
		list: 'foodmarts',
		all: '/foodmarts/listings',
		card: (x) => ({ title: x.title, sub: x.address, price: '', to: `/foodmarts/${x.slug}/visit-mart/${x.slug}` })
	},
	{
		key: 'market',
		name: 'Marketplace',
		icon: '🛍️',
		near: false,
		fetch: getAllProducts,
		words: 'name',
		list: 'products',
		all: '/marketplace/shop',
		card: (x) => ({ title: x.name, sub: x.shortDescription, price: naira(x.price), to: `/marketplace/product/${x.slug}/view` })
	},
	{
		key: 'stays',
		name: 'Stays',
		icon: '🏨',
		near: true,
		fetch: getAllBookingsPropertyApi,
		words: 'title',
		list: 'bookingLists',
		all: '/bookings/listings',
		card: (x) => ({ title: x.title, sub: x.propertyAddress, price: naira(x.price), to: `/bookings/listings/${x.slug}/view` })
	},
	{
		key: 'estate',
		name: 'Real estate',
		icon: '🏘️',
		near: true,
		fetch: getAllEstatessPropertyApi,
		words: 'title',
		list: 'propertyListings',
		all: '/realestate/listings',
		card: (x) => ({ title: x.title, sub: x.propertyAddress || x.address, price: naira(x.price), to: `/realestate/listings/${x.slug}/view` })
	}
];

export const PAGE_SIZE = 8;

/** The list query for one section. `s` is the search as read from the address. */
export function queryFor(section, s) {
	if (section.directory) {
		const query = { limit: PAGE_SIZE };
		// a chosen market lists all of its shops, whatever the words and distance
		if (section.key === 'shops' && s.market) return { ...query, limit: 24, market: s.market };
		if (s.q) query.q = s.q;
		if (s.point) Object.assign(query, { lat: s.point.lat, lng: s.point.lng, radiusKm: s.radius });
		return query;
	}
	const query = { limit: PAGE_SIZE, offset: 0 };
	if (s.q) query[section.words] = s.q;
	if (section.near && s.point) Object.assign(query, { lat: s.point.lat, lng: s.point.lng, radiusKm: s.radius });
	if (section.key === 'market') {
		if (s.state) query.productState = s.state;
		if (s.lga) query.productLga = s.lga;
		if (s.market) query.market = s.market;
		// reg-358: while the cart holds items, goods come from its area
		Object.assign(query, s.browse);
	}
	return query;
}

/** Everything on the page that has real coordinates, for the map. Goods have none of their own. */
export function pinsOf(rows) {
	return rows.flatMap(({ section, items }) =>
		items
			.map((item) => {
				const lat = parseFloat(item.latitude ?? item.lat);
				const lng = parseFloat(item.longitude ?? item.lng);
				if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
				const card = section.card(item);
				return { key: `${section.key}-${item.id}`, lat, lng, icon: section.icon, title: card.title, sub: card.sub, to: card.to };
			})
			.filter(Boolean)
	);
}

export function readSearch(params) {
	const lat = parseFloat(params.get('lat'));
	const lng = parseFloat(params.get('lng'));
	return {
		q: (params.get('q') || '').trim(),
		point: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null,
		place: params.get('place') || '',
		radius: Number(params.get('radius')) || 25,
		state: params.get('state') || '',
		lga: params.get('lga') || '',
		market: params.get('market') || '',
		tab: params.get('tab') || 'all'
	};
}

/** "See all" keeps the words, and the place for the near-me services. */
export function seeAll(section, s) {
	const p = new URLSearchParams();
	if (s.q) p.set('q', s.q);
	if (section.near && s.point) {
		p.set('lat', s.point.lat);
		p.set('lng', s.point.lng);
		p.set('place', s.place);
	}
	const query = p.toString();
	return query ? `${section.all}?${query}` : section.all;
}
