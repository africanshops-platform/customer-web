/** What the AgroTerraYield map says and how it is grouped (reg-441). The phone app keeps the same rules in app/features/agro/utils/agro.ts. */
export const MAP = '/agroterra';
export const RADII = [150, 500, 1500];
/** South-west and north-east corners of the continent and its islands. */
export const AFRICA = [[-35, -18], [37.5, 52]];

const EMOJI = {
	maize: '🌽', rice: '🍚', millet: '🌾', sorghum: '🌾', wheat: '🌾', teff: '🌾', cocoa: '🍫', coffee: '☕', tea: '🍵', ginger: '🫚', sesame: '🌱', groundnut: '🥜', cashew: '🌰', 'shea-nut': '🌰',
	'cowpea-beans': '🫘', soybean: '🫘', yam: '🍠', cassava: '🍠', 'sweet-potato': '🍠', potato: '🥔', 'irish-potato': '🥔', onion: '🧅', tomato: '🍅', pepper: '🌶️', okra: '🥬', cotton: '🧶', dates: '🌴', 'oil-palm': '🌴',
	banana: '🍌', plantain: '🍌', citrus: '🍊', pineapple: '🍍', mango: '🥭', vanilla: '🌼', gold: '🪙', lithium: '🔋'
};
const BY_GROUP = { cash: '🌱', food: '🌾', fresh: '🥬', mineral: '⛏️', other: '🌿' };
const GROUP_OF = { CASH_CROP: 'cash', CEREAL: 'food', TUBER: 'food', LEGUME: 'food', FRUIT: 'fresh', VEGETABLE: 'fresh' };

export const groupOf = ({ category = '' }) => GROUP_OF[category] ?? (/METAL|MINERAL|GEM|STONE|ENERGY|FUEL/.test(category) ? 'mineral' : 'other');
export const emojiOf = (p) => (p ? (EMOJI[p.slug] ?? BY_GROUP[groupOf(p)]) : '📍');

const GROUPS = [['cash', 'Cash crops'], ['food', 'Food crops'], ['fresh', 'Fruit and vegetables'], ['mineral', 'Minerals'], ['other', 'More']];
export const cropGroups = (crops = []) => GROUPS.map(([key, label]) => ({ key, label, crops: crops.filter((c) => groupOf(c) === key) })).filter((g) => g.crops.length);

/** 18,000 kg reads 18 tonnes. Null when the farmer gave no weight: never shown as 0. */
export function weight(kg) {
	if (kg === null || kg === undefined) return null;
	if (kg < 1000) return `${Math.round(kg).toLocaleString('en-NG')} kg`;
	const t = Math.round(kg / 100) / 10;
	return `${t.toLocaleString('en-NG')} ${t === 1 ? 'tonne' : 'tonnes'}`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function monthName(ym, now = new Date()) {
	const [y, m] = ym.split('-').map(Number);
	return y === now.getFullYear() ? MONTHS[m - 1] : `${MONTHS[m - 1]} ${y}`;
}

/** "Ready by": this month and the next five. */
export function monthChoices(now = new Date()) {
	return Array.from({ length: 6 }, (_, i) => {
		const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
		const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
		return { value, label: monthName(value, now) };
	});
}

export function readyLine(p, now = new Date()) {
	if (p.status === 'IN_STORE') return 'In store now';
	if (p.status === 'READY') return 'Ready now';
	return p.readyMonth ? `Ready in ${monthName(p.readyMonth, now)}` : 'Month not given';
}

const MINE_STEPS = ['', 'Opening', 'Opening', 'Digging', 'Processing', 'Ready'];
const FARM_STEPS = ['', 'Planted', 'Growing', 'Flowering', 'Harvesting', 'Ready'];
export const stepName = (kind, step) => (kind === 'MINE' ? MINE_STEPS : FARM_STEPS)[step] ?? '';

export function distanceText(km) {
	if (km === null || km === undefined) return null;
	return km < 1 ? 'Near you' : `${Math.round(km).toLocaleString('en-NG')} km`;
}
export const placeLine = (p) => [p.districtName, p.region?.name, p.countryName].filter(Boolean).join(', ');

/** Which pin a producer belongs to at the level on the map. Producers carry names, and their state's id. */
export function regionOf(level, producer, regions) {
	if (level === 'state') return regions.find((r) => r.id === producer.region?.id);
	const name = level === 'country' ? producer.countryName : producer.districtName;
	return name ? regions.find((r) => r.name === name) : undefined;
}

/**
 * Which pins have room for their name. `spots` is [{ id, x, y, name }] in screen pixels, most important first.
 * A pin with no room shrinks to its symbol, so Accra, Lome and Cotonou can all be seen and pressed; zooming in gives the names back.
 */
export function namedPins(spots) {
	const named = new Map();
	const halfOf = (name) => 34 + Math.min(name.length, 18) * 4;
	spots.forEach(({ id, x, y, name }, i) => {
		const half = halfOf(name);
		const crowded = spots.some((o) => o.id !== id && Math.abs(o.x - x) < half + (named.get(o.id) ?? 18) && Math.abs(o.y - y) < 32);
		if (i === 0 || !crowded) named.set(id, half);
	});
	return new Set(named.keys());
}

export const isPlaced = (r) => typeof r?.lat === 'number' && typeof r?.lng === 'number';

/** Bars compare like with like: weight when every line has one, else how many producers grow it. */
export function barsOf(region) {
	const rows = (region?.produce ?? []).slice(0, 3);
	const byWeight = rows.length > 0 && rows.every((r) => r.expectedKg);
	const of = (r) => (byWeight ? r.expectedKg : r.producers);
	const top = Math.max(1, ...rows.map(of));
	return rows.map((r) => ({ ...r, share: Math.max(8, Math.round((of(r) / top) * 100)), say: weight(r.expectedKg) ?? `${r.producers} ${r.producers === 1 ? 'producer' : 'producers'}` }));
}

const KEYS = ['country', 'state', 'lga', 'crop', 'kind', 'month', 'km'];
/** Everything chosen lives in the address, so Back and a shared link open the same map. */
export const readChoice = (search) => Object.fromEntries(KEYS.map((k) => [k, search.get(k) || undefined]));

/** One step changes what hangs under it: a new country clears the state and the LGA. */
export function nextSearch(choice, change) {
	const next = { ...choice, ...change };
	if ('country' in change) Object.assign(next, { state: undefined, lga: undefined, km: undefined }, change);
	else if ('state' in change) Object.assign(next, { lga: undefined }, change);
	if (change.km) Object.assign(next, { country: undefined, state: undefined, lga: undefined });
	return Object.fromEntries(Object.entries(next).filter(([, v]) => v));
}

export function toQuery(choice, point) {
	const near = choice.km && point ? { radiusKm: choice.km } : {};
	const where = near.radiusKm ? {} : { country: choice.country, state: choice.state, lga: choice.lga };
	return Object.fromEntries(Object.entries({ ...where, ...near, ...(point ?? {}), crop: choice.crop, kind: choice.kind, readyMonth: choice.month }).filter(([, v]) => v !== undefined));
}
