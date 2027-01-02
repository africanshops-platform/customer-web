/** The words and sums of the bulk request screens. The server checks every rule again; these only tell the buyer first. */
export const MEASURES = [
	['moisture', 'Moisture'],
	['foreignMatter', 'Foreign matter'],
	['brokenGrains', 'Broken grains']
];
export const PHOTOS = ['yellow-maize', 'rice', 'brown-beans', 'millet'];
export const LONGEST_DAYS = 14;
const MOST_PARTS = 100;
const MOST_NAIRA = 1_000_000_000;

export const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG')}`;
export const bags = (n) => `${Number(n || 0).toLocaleString('en-NG')} ${Number(n) === 1 ? 'bag' : 'bags'}`;
export const dayOf = (date) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' });
export const inDays = (days, now = Date.now()) => now + days * 86400000;
export const smallestPart = (quantity) => Math.max(1, Math.ceil(quantity / MOST_PARTS));

export const EMPTY = {
	commodity: '', unitKg: 50, quantity: '', state: '', lga: '', marketId: '', marketName: '', deliverTo: '', all: true, acceptAtLeast: '',
	limits: { moisture: '', foreignMatter: '', brokenGrains: '' }, noLiveInsects: true, packing: '', cropYear: '', note: '', unitPrice: '', openDays: 7, minPart: ''
};

const whole = (v) => /^\d+$/.test(String(v)) && Number(v) > 0;
const percent = (v) => Number(v) >= 0.1 && Number(v) <= 100;

/** What still stops this step, in plain words, or ''. */
export function problemOf(step, f) {
	const q = Number(f.quantity);

	if (step === 1) {
		if (!f.commodity) return 'Choose the goods.';
		if (!whole(f.quantity) || q < 2 || q > 100000) return 'Say how many bags you need, 2 or more.';
		if (!f.marketId) return 'Choose the market that collects the goods.';
		if (!f.deliverTo.trim()) return 'Say where the goods should go.';
		if (!f.all && (!whole(f.acceptAtLeast) || Number(f.acceptAtLeast) > q)) return `Say the least you will take, up to ${bags(q)}.`;
	}
	if (step === 2) {
		if (!percent(f.limits.moisture)) return 'Say the highest moisture you accept.';
		if (Object.values(f.limits).some((v) => v !== '' && !percent(v))) return 'Each limit must be between 0.1 and 100 percent.';
	}
	if (step === 3) {
		if (!whole(f.unitPrice)) return 'Say what you will pay for one bag, in whole naira.';
		if (q * Number(f.unitPrice) > MOST_NAIRA) return 'This request is too large to take online. Please contact us.';
		const part = Number(f.minPart || smallestPart(q));
		if (!whole(part) || part > q || part < smallestPart(q)) return `The smallest part must be ${smallestPart(q)} to ${bags(q)}.`;
	}
	return '';
}

/** Only what the server asks for. */
export function toDto(f) {
	const quantity = Number(f.quantity);

	return {
		commodity: f.commodity, unitKg: f.unitKg, quantity, minPart: Number(f.minPart || smallestPart(quantity)), acceptAtLeast: f.all ? quantity : Number(f.acceptAtLeast),
		unitPrice: Number(f.unitPrice), openDays: f.openDays, marketId: f.marketId, deliverTo: f.deliverTo.trim(),
		standard: {
			source: 'OWN',
			limits: MEASURES.filter(([key]) => f.limits[key] !== '').map(([key]) => ({ key, max: Number(f.limits[key]) })),
			noLiveInsects: f.noLiveInsects, packing: f.packing.trim(), cropYear: f.cropYear ? Number(f.cropYear) : null, note: f.note.trim()
		}
	};
}

export const standardRows = (s) =>
	[
		...MEASURES.map(([key, label]) => [label, s.limits.find((l) => l.key === key)]).filter(([, l]) => l).map(([label, l]) => [label, `at most ${Number(l.max).toFixed(1)}%`]),
		s.noLiveInsects && ['Live insects', 'none'],
		s.packing && ['Packing', s.packing],
		s.cropYear && ['Crop', String(s.cropYear)]
	].filter(Boolean);

export const STATUS = {
	DRAFT: { label: 'Not paid yet', tone: 'orange' },
	OPEN: { label: 'Finding sellers', tone: 'orange' },
	CALLED: { label: 'Sellers found', tone: 'green' },
	UNFILLED: { label: 'Did not fill', tone: 'red' },
	CANCELLED: { label: 'Cancelled', tone: '' }
};
const STAGES = ['Paid', 'Sellers found', 'Inspecting', 'Packed', 'With you'];
const REACHED = { DRAFT: 0, OPEN: 1, CALLED: 2 };
export const stagesOf = (status) =>
	status in REACHED ? STAGES.map((label, i) => ({ label, state: ['next', 'now', 'done'][Math.sign(REACHED[status] - i) + 1] })) : [];

export const nowLine = (r) =>
	({
		DRAFT: 'Sellers see it once you have paid.',
		OPEN: `Sellers can offer until ${dayOf(r.closesAt)}.`,
		CALLED: 'We are calling the sellers to bring their bags to the warehouse.',
		UNFILLED: 'Sellers did not offer enough before the closing date.',
		CANCELLED: 'You cancelled this request.'
	})[r.status] ?? '';
