import { imageOf, pinsOf, queryFor, readSearch, SECTIONS, seeAll } from '../searchSections';

jest.mock('app/configs/data/client/RepositoryClient', () => ({}));

const by = (key) => SECTIONS.find((s) => s.key === key);
const search = readSearch(new URLSearchParams('q=rice&lat=9.06&lng=7.48&place=Abuja&radius=10&state=S1&market=M1'));

describe('combined search', () => {
	it('narrows near-me services by distance, and Marketplace by state and market', () => {
		expect(queryFor(by('stays'), search)).toEqual({ limit: 8, offset: 0, title: 'rice', lat: 9.06, lng: 7.48, radiusKm: 10 });
		expect(queryFor(by('market'), search)).toEqual({ limit: 8, offset: 0, name: 'rice', productState: 'S1', market: 'M1' });
	});

	it('reads an empty address as a search of everything, anywhere', () => {
		expect(readSearch(new URLSearchParams(''))).toMatchObject({ q: '', point: null, radius: 25, tab: 'all' });
	});

	it('keeps the words and place on "See all" only where the list can use them', () => {
		expect(seeAll(by('food'), search)).toBe('/foodmarts/listings?q=rice&lat=9.06&lng=7.48&place=Abuja');
		expect(seeAll(by('market'), search)).toBe('/marketplace/shop?q=rice');
	});

	it('takes the first picture in whichever field a service uses', () => {
		expect(imageOf({ imageLinks: [{ url: 'a.jpg' }] })).toBe('a.jpg');
		expect(imageOf({ imageSrc: null, listingImages: [] })).toBeNull();
	});

	it('searches shops by words and place, and lists a chosen market in full', () => {
		expect(queryFor(by('markets'), search)).toEqual({ limit: 8, q: 'rice', lat: 9.06, lng: 7.48, radiusKm: 10 });
		expect(queryFor(by('shops'), search)).toEqual({ limit: 24, market: 'M1' });
	});

	it('pins only results with real coordinates', () => {
		const pins = pinsOf([{ section: by('shops'), items: [{ id: '1', name: 'A', latitude: '9.1', longitude: '7.4' }, { id: '2', name: 'B' }] }]);
		expect(pins).toHaveLength(1);
		expect(pins[0]).toMatchObject({ lat: 9.1, lng: 7.4, title: 'A', to: '/marketplace/store/1/view' });
	});
});
