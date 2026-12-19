/** RE-0 D2/D5: show only the facts a listing really has. Land and plots have no rooms, so no "0 bedrooms" and no "–" tiles. */
export function homeFacts(h = {}) {
	const n = (v) => Number(v) || 0;
	return [
		{ key: 'rooms', value: n(h.roomCount), caption: 'bedrooms', short: `🛏 ${n(h.roomCount)}` },
		{ key: 'baths', value: n(h.bathroomCount), caption: 'bathrooms', short: `🛁 ${n(h.bathroomCount)}` },
		{ key: 'sitting', value: n(h.sittingroomCount), caption: 'sitting rooms', short: `🛋 ${n(h.sittingroomCount)}` },
		{ key: 'area', value: n(h.sqmArea), caption: 'm²', short: `📏 ${n(h.sqmArea)} m²` }
	].filter((f) => f.value > 0);
}

/** One line for cards, for example "🛏 3 · 🛁 3 · 📏 165 m²"; empty text when nothing is known. */
export const factsLine = (h) => homeFacts(h).map((f) => f.short).join(' · ');
