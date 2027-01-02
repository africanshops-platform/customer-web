import { barsOf, cropGroups, distanceText, namedPins, nextSearch, readyLine, regionOf, toQuery, weight } from '../agroModel';

test('weights read in tonnes, and a missing weight is never 0', () => {
	expect(weight(18000)).toBe('18 tonnes');
	expect(weight(1000)).toBe('1 tonne');
	expect(weight(450)).toBe('450 kg');
	expect(weight(null)).toBeNull();
});

test('bars fall back to producers when one line has no weight', () => {
	const [maize, tin] = barsOf({ produce: [{ slug: 'maize', producers: 1, expectedKg: 9000 }, { slug: 'tin', producers: 2, expectedKg: null }] });
	expect([maize.share, tin.share]).toEqual([50, 100]);
	expect(tin.say).toBe('2 producers');
});

test('a new country clears the state and LGA under it, and keeps the crop', () => {
	expect(nextSearch({ country: 'ng', state: 'kd', lga: 'z', crop: 'maize' }, { country: 'gh' })).toEqual({ country: 'gh', crop: 'maize' });
	expect(nextSearch({ country: 'ng', state: 'kd', lga: 'z' }, { state: 'kn' })).toEqual({ country: 'ng', state: 'kn' });
	expect(nextSearch({ country: 'ng', state: 'kd' }, { km: '150' })).toEqual({ km: '150' });
});

test('a radius is only sent once the place of the visitor is known', () => {
	expect(toQuery({ km: '500' }, null)).toEqual({});
	expect(toQuery({ km: '500', crop: 'maize' }, { lat: 11, lng: 7 })).toEqual({ radiusKm: '500', lat: 11, lng: 7, crop: 'maize' });
});

test('a producer finds its pin at each level', () => {
	const p = { countryName: 'Nigeria', districtName: 'Zaria', region: { id: 'kd' } };
	expect(regionOf('country', p, [{ id: 'ng', name: 'Nigeria' }]).id).toBe('ng');
	expect(regionOf('state', p, [{ id: 'kd', name: 'Kaduna' }]).id).toBe('kd');
	expect(regionOf('lga', p, [{ id: 'z', name: 'Zaria' }]).id).toBe('z');
	expect(regionOf('lga', { ...p, districtName: null }, [{ id: 'z', name: 'Zaria' }])).toBeUndefined();
});

test('crowded pins lose their names, the chosen one keeps it', () => {
	const named = namedPins([{ id: 'ng', x: 100, y: 100, name: 'Nigeria' }, { id: 'bj', x: 130, y: 105, name: 'Benin' }, { id: 'ke', x: 500, y: 200, name: 'Kenya' }]);
	expect([...named]).toEqual(['ng', 'ke']);
});

test('dates and distances in plain words', () => {
	const now = new Date(2027, 0, 2);
	expect(readyLine({ status: 'GROWING', readyMonth: '2027-02' }, now)).toBe('Ready in February');
	expect(readyLine({ status: 'GROWING', readyMonth: '2028-02' }, now)).toBe('Ready in February 2028');
	expect(readyLine({ status: 'GROWING', readyMonth: null }, now)).toBe('Month not given');
	expect(distanceText(null)).toBeNull();
	expect(distanceText(0.4)).toBe('Near you');
	expect(cropGroups([{ slug: 'tin', category: 'BASE_METAL' }, { slug: 'x', category: 'NEW_KIND' }]).map((g) => g.key)).toEqual(['mineral', 'other']);
});
