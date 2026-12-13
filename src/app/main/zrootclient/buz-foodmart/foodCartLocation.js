/**
 * The place ids a food cart session is created with (country, state, LGA, district) and its shop. The restaurant, club or spot is the main location its dishes
 * come from (founder, 11 Dec 2026), so its ids win; a dish's own ids are only a fallback. Found live that day: a dish list without them made the
 * add fail on the server ("countryId is missing").
 */
export function foodCartLocationIds(foodMart, menu) {
	return {
		shopID: foodMart?.shop ?? menu?.shop,
		countryId: foodMart?.foodMartCountry ?? menu?.foodMartMenuCountry,
		stateId: foodMart?.foodMartState ?? menu?.foodMartMenuState,
		lgaId: foodMart?.foodMartLga ?? menu?.foodMartMenuLga,
		districtId: foodMart?.foodDistrict ?? menu?.foodMartMenuDistrict
	};
}
