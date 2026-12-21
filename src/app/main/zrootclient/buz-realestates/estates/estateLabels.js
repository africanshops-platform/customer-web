export const STAGE_LABEL = { PRESALE: 'Presale', BUILDING: 'Being built', READY: 'Ready to move in' };

export const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG')}`;

/** "24 of 40 available": homes that can be bought or rented now, out of the declared total. Sold and let homes are only counted, never shown. */
export const availability = (e) =>
	e.totalUnits > 0 ? `${e.availableCount} of ${e.totalUnits} available` : `${e.availableCount} available`;

export const cheapest = (e) => {
	// fromPrice is the cheapest open home at its all-in price (what the estate page shows); the unit types' priceFrom is only the base price.
	if (Number(e.fromPrice) > 0) return Number(e.fromPrice);
	const prices = (e.unitTypes || []).map((u) => Number(u.priceFrom)).filter((p) => p > 0);
	return prices.length ? Math.min(...prices) : null;
};

/** A short, readable address word for a company: "Kano Nassarawa GRA Properties" becomes kano-nassarawa-gra-properties. */
export const companySlug = (name = '') =>
	String(name).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** The address of a company's homes page. */
export const companyLink = (name) => `/realestate/listings?company=${companySlug(name)}`;
