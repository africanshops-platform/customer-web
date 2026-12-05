import { SEARCHES, searchTarget } from '../ModernLandingPage';

jest.mock('src/app/main/zrootclient/buz-marketplace/shops/components/CategoryAndTradehub', () => () => null);
jest.mock('src/app/shared-components/platform-stats/PlatformStatsStrip', () => () => null);
jest.mock('../bookingshub/BookingsHub', () => () => null);
jest.mock('../restaurantclubspotshub/RestaurantAndSpotsHub', () => () => null);

const by = (name) => SEARCHES.find((s) => s.name === name);

describe('home page search', () => {
	it('carries the words to the list page', () => {
		expect(searchTarget(by('Marketplace'), ' rice 50kg ')).toBe('/marketplace/shop?q=rice%2050kg');
		expect(searchTarget(by('Stays'), '')).toBe('/bookings/listings');
	});

	it('opens repair shops without a query', () => {
		expect(searchTarget(by('Engineering'), 'generator')).toBe('/engineering/find-shops');
	});
});
