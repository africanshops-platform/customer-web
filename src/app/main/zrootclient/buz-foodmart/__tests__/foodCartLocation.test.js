import { foodCartLocationIds } from '../foodCartLocation';

describe('foodCartLocationIds', () => {
	const mart = { foodMartCountry: 'c1', foodMartState: 's1', foodMartLga: 'l1', foodDistrict: 'd1', shop: 'sh1' };
	const dish = { foodMartMenuCountry: 'c9', foodMartMenuState: 's9', foodMartMenuLga: 'l9', foodMartMenuDistrict: 'd9', shop: 'sh9' };

	it("takes the restaurant's ids, not the dish's", () => {
		expect(foodCartLocationIds(mart, dish)).toEqual({ shopID: 'sh1', countryId: 'c1', stateId: 's1', lgaId: 'l1', districtId: 'd1' });
	});

	it("falls back to the dish's ids only when the restaurant has none", () => {
		expect(foodCartLocationIds({}, dish)).toEqual({ shopID: 'sh9', countryId: 'c9', stateId: 's9', lgaId: 'l9', districtId: 'd9' });
		expect(foodCartLocationIds(undefined, undefined)).toEqual({ shopID: undefined, countryId: undefined, stateId: undefined, lgaId: undefined, districtId: undefined });
	});
});
