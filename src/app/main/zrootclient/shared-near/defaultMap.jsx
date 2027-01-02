import { useEffect } from 'react';
import { TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';

/**
 * The platform's map style (founder, 2 Oct and 5 Dec): OpenStreetMap tiles and the orange teardrop pin of the merchant
 * order-detail map. Every customer-web map takes its tiles from here.
 */
export const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

export function MapTiles() {
	const map = useMap();

	// Leaflet focuses the map on every press, which scrolled the side column under the pointer: the click then missed the pin
	// and the first press on any map did nothing. Focus it without scrolling.
	useEffect(() => {
		const el = map.getContainer();
		el.focus = () => HTMLElement.prototype.focus.call(el, { preventScroll: true });
		return () => {
			delete el.focus;
		};
	}, [map]);

	return <TileLayer url={TILE_URL} maxZoom={19} attribution="&copy; OpenStreetMap" />;
}

/** `symbol` is one of our own fixed emoji, never text from a listing. */
export function pinIcon(symbol) {
	return L.divIcon({
		className: '',
		html: `<div style="width:34px;height:44px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.4))"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 54" width="34" height="44"><defs><linearGradient id="afpin" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f97316"/><stop offset="100%" stop-color="#dc2626"/></linearGradient></defs><path d="M21 0C9.4 0 0 9.4 0 21c0 15.5 21 33 21 33S42 36.5 42 21C42 9.4 32.6 0 21 0z" fill="url(#afpin)" stroke="white" stroke-width="2"/><text x="21" y="28" text-anchor="middle" font-size="18">${symbol}</text></svg></div>`,
		iconSize: [34, 44],
		iconAnchor: [17, 44],
		popupAnchor: [0, -40]
	});
}
