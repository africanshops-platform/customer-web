import { SEARCHES, searchTarget } from '../searchVerticals';

const by = (name) => SEARCHES.find((s) => s.name === name);

describe('home page search', () => {
	it('carries the words to the list page', () => {
		expect(searchTarget(by('Marketplace'), ' rice 50kg ')).toBe('/marketplace/shop?q=rice%2050kg');
		expect(searchTarget(by('Stays'), '')).toBe('/bookings/listings');
	});

	it('opens repair shops without a query', () => {
		expect(searchTarget(by('Engineering'), 'generator')).toBe('/engineering/find-shops');
	});

	it('adds the place only for services with the near-me filter', () => {
		const abuja = { lat: 9.07, lng: 7.4, label: 'Abuja, Nigeria' };
		expect(searchTarget(by('Stays'), 'reens suites', abuja)).toBe('/bookings/listings?q=reens%20suites&lat=9.07&lng=7.4&place=Abuja%2C%20Nigeria');
		expect(searchTarget(by('Marketplace'), 'rice', abuja)).toBe('/marketplace/shop?q=rice');
	});

	it('searches everything first', () => {
		expect(SEARCHES[0].name).toBe('All');
		expect(searchTarget(SEARCHES[0], 'rice')).toBe('/search?q=rice');
	});
});
