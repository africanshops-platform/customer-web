import { haversineKm } from "./geo";
import { isValidPoint, toCoordinate } from "../../shared-near/nearby";

/**
 * Repair shops around a point, nearest first, each with its distanceKm. With no point (near-me off) every shop is returned
 * as it came; with a point, shops outside the radius or without a location are left out, like the other listing pages.
 */
export function shopsNear(shops, point, radiusKm) {
	if (!point) return shops || [];
	return (shops || [])
		.map((shop) => {
			const at = { lat: toCoordinate(shop.latitude), lng: toCoordinate(shop.longitude) };
			return { ...shop, distanceKm: isValidPoint(at) ? haversineKm(point.lat, point.lng, at.lat, at.lng) : null };
		})
		.filter((shop) => shop.distanceKm !== null && shop.distanceKm <= radiusKm)
		.sort((a, b) => a.distanceKm - b.distanceKm);
}
