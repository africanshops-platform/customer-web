import { useEffect, useMemo, useRef, useState } from 'react';
import { Circle, CircleMarker, MapContainer, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapTiles } from '../shared-near/defaultMap';
import { AFRICA, emojiOf, isPlaced, namedPins } from './agroModel';

const escapeHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function pill(region, on, named) {
	const first = region.produce[0];
	const mine = first && /METAL|MINERAL|GEM/.test(first.category);
	return L.divIcon({
		className: '',
		iconSize: [0, 0],
		html: `<div class="agt-pin${on ? ' on' : ''}${mine ? ' m' : ''}${named ? '' : ' s'}"><i>${emojiOf(first)}</i>${named ? `<b>${escapeHtml(region.name)}</b>` : ''}${named || region.producers > 1 ? `<em>${Number(region.producers)}</em>` : ''}</div>`
	});
}

/** Moves the map when the place, the level or the radius changes, not on every filter. */
function View({ frame, points, selected }) {
	const map = useMap();
	const last = useRef('');

	useEffect(() => {
		if (last.current === frame || (!points && frame !== 'africa')) return;
		last.current = frame;
		const pad = map.getSize().x > 620 ? { paddingTopLeft: [60, 70], paddingBottomRight: [60, 160] } : { paddingTopLeft: [30, 80], paddingBottomRight: [30, 60] };
		if (!points || frame === 'africa') map.fitBounds(AFRICA, { ...pad, animate: false });
		else if (points.length === 1) map.setView(points[0], 9);
		else map.flyToBounds(L.latLngBounds(points), { ...pad, maxZoom: 10, duration: 0.8 });
	}, [map, frame, points]);

	useEffect(() => {
		if (selected && last.current) map.panInside(selected, { paddingTopLeft: [110, 110], paddingBottomRight: [110, 240] });
	}, [map, selected]);

	// The column changes width when the page is resized; Leaflet has to be told.
	useEffect(() => {
		const watch = new ResizeObserver(() => map.invalidateSize());
		watch.observe(map.getContainer());
		return () => watch.disconnect();
	}, [map]);

	return null;
}

/** The chosen pin keeps its name first, then the places with the most producers. */
function Pins({ regions, selectedId, onSelect }) {
	const map = useMap();
	const [zoom, setZoom] = useState(() => map.getZoom());
	useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
	const named = useMemo(() => {
		const order = [...regions].sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId) || b.producers - a.producers);
		return namedPins(order.map((r) => ({ id: r.id, name: r.name, ...map.project([r.lat, r.lng], zoom) })));
	}, [map, regions, selectedId, zoom]);

	return regions.map((r) => (
		<Marker key={r.id} position={[r.lat, r.lng]} icon={pill(r, r.id === selectedId, named.has(r.id))} zIndexOffset={r.id === selectedId ? 1000 : r.producers * 10} title={`${r.name}, ${r.producers}`} eventHandlers={{ click: () => onSelect?.(r.id) }} />
	));
}

export default function AgroMap({ regions, frame, ready, selectedId, onSelect, point, radiusKm, exact = [], onOpen }) {
	const placed = useMemo(() => regions.filter(isPlaced), [regions]);
	const grown = useMemo(() => placed.filter((r) => r.producers > 0), [placed]);
	const points = useMemo(() => {
		if (!ready) return null;
		const list = placed.map((r) => [r.lat, r.lng]);
		if (radiusKm && point) list.push([point.lat, point.lng]);
		return list.length ? list : null;
	}, [ready, placed, radiusKm, point]);
	const chosen = placed.find((r) => r.id === selectedId);
	const selected = useMemo(() => (chosen ? [chosen.lat, chosen.lng] : null), [chosen?.lat, chosen?.lng]);

	return (
		<MapContainer bounds={AFRICA} scrollWheelZoom zoomSnap={0.25} zoomControl={false} minZoom={3} className="agt-leaflet">
			<MapTiles />
			<View frame={frame} points={points} selected={selected} />
			{placed.filter((r) => !r.producers).map((r) => (
				<CircleMarker key={`${r.id}-${r.id === selectedId}`} center={[r.lat, r.lng]} radius={r.id === selectedId ? 9 : 5} pathOptions={{ color: '#fff', weight: 2, fillColor: r.id === selectedId ? '#F2A900' : '#0F3D2E', fillOpacity: r.id === selectedId ? 1 : 0.35 }} eventHandlers={{ click: () => onSelect?.(r.id) }}>
					<Tooltip>{r.name}: no one listed yet</Tooltip>
				</CircleMarker>
			))}
			<Pins regions={grown} selectedId={selectedId} onSelect={onSelect} />
			{exact.map((p) => (
				<CircleMarker key={p.id} center={[p.exact.lat, p.exact.lng]} radius={8} pathOptions={{ color: '#fff', weight: 3, fillColor: '#3f8a46', fillOpacity: 1 }} eventHandlers={{ click: () => onOpen(p.id) }}>
					<Tooltip>{p.name}</Tooltip>
				</CircleMarker>
			))}
			{point && radiusKm && <Circle center={[point.lat, point.lng]} radius={radiusKm * 1000} pathOptions={{ color: '#0F3D2E', weight: 1.5, dashArray: '6 7', fillColor: '#F2A900', fillOpacity: 0.07 }} interactive={false} />}
			{point && <CircleMarker center={[point.lat, point.lng]} radius={7} pathOptions={{ color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }} interactive={false} />}
		</MapContainer>
	);
}
