export function productQuery(marketId, { q, category, min, max, limit }) {
	const query = { market: marketId, limit, offset: 0 };
	if (q) query.name = q;
	if (category) query.productCategory = category;
	if (min) query.minPrice = min;
	if (max) query.maxPrice = max;
	return query;
}

/** The market, then every shop in it that saved its own spot (the rest would only stack on the market's pin). */
export function shopPins(market, shops) {
	const pins = [];
	const add = (key, item, icon, to) => {
		const lat = parseFloat(item.latitude);
		const lng = parseFloat(item.longitude);
		if (Number.isFinite(lat) && Number.isFinite(lng)) pins.push({ key, lat, lng, icon, title: item.name, sub: item.address, to });
	};
	if (market) add(`market-${market.id}`, market, '🏪', null);
	shops.filter((s) => !s.locationFromMarket).forEach((s) => add(`shop-${s.id}`, s, '🏬', `/marketplace/store/${s.id}/view`));
	return pins;
}
