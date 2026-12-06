/** Distance in km between two { lat, lng } points (haversine). */
export function distanceKm(a, b) {
	const rad = (d) => (d * Math.PI) / 180;
	const dLat = rad(b.lat - a.lat);
	const dLng = rad(b.lng - a.lng);
	const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
	return 6371 * 2 * Math.asin(Math.sqrt(x));
}

/** The entrance of an estate as a map point, or null when it has none. */
export function estatePoint(e) {
	const lat = Number(e?.entranceLat);
	const lng = Number(e?.entranceLng);
	return Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) ? { lat, lng } : null;
}
