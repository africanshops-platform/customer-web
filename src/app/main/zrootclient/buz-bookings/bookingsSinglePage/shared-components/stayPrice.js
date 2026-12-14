/**
 * The price a stay page headline shows (reg-222). A stay rented by the room is priced by its rooms, so the badge must agree with them:
 * the cheapest room, with "from" when the rooms differ. A whole-property stay keeps its own price.
 */
export function stayHeadlinePrice(listing) {
	const rooms = listing?.isRentIndividualRoom ? listing?.rooms || [] : [];
	const prices = rooms.map((r) => Number(r?.price)).filter((n) => Number.isFinite(n) && n > 0);

	if (prices.length === 0) return { amount: listing?.price, from: false };

	return { amount: Math.min(...prices), from: new Set(prices).size > 1 };
}
