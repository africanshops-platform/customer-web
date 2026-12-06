export const STAGE_LABEL = { PRESALE: 'Presale', BUILDING: 'Being built', READY: 'Ready to move in' };

export const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG')}`;

/** "24 of 40 available": homes that can be bought or rented now, out of the declared total. Sold and let homes are only counted, never shown. */
export const availability = (e) =>
	e.totalUnits > 0 ? `${e.availableCount} of ${e.totalUnits} available` : `${e.availableCount} available`;

export const cheapest = (e) => {
	const prices = (e.unitTypes || []).map((u) => Number(u.priceFrom)).filter((p) => p > 0);
	return prices.length ? Math.min(...prices) : null;
};
