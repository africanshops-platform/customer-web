import { useEffect, useMemo } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import Skeleton from '@mui/material/Skeleton';
import { MapContainer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapTiles, pinIcon } from '../../shared-near/defaultMap';
import { NearbyOverlays } from '../../shared-near/NearbyMapLayers';

function numberedPin(n, active) {
	const bg = active ? '#f97316' : '#0f2a4a';
	return L.divIcon({
		className: '',
		html: `<div style="transform:translate(-50%,-50%);width:${active ? 36 : 30}px;height:${active ? 36 : 30}px;border-radius:50%;background:${bg};color:#fff;font:700 13px sans-serif;display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.45)">${n}</div>`,
		iconSize: [0, 0]
	});
}

function Fit({ points, maxZoom }) {
	const map = useMap();
	useEffect(() => {
		if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [50, 50], maxZoom });
	}, [points, map, maxZoom]);
	return null;
}

/**
 * launch-75: the map of the approved drawings: numbered pins that match the numbers on the cards beside it, and an
 * "On this screen" list under it. items: [{ id, lat, lng, name }] in card order.
 */
/** The map's own loading state (the content area shows the platform page loader; the map says what it is waiting for). */
function MapLoading() {
	return (
		<div className="absolute inset-0 flex flex-col items-center justify-center gap-12" style={{ zIndex: 1000, background: 'rgba(243,244,246,.82)', backdropFilter: 'blur(2px)' }} role="status" data-testid="map-loading">
			<div className="relative" style={{ width: 64, height: 64 }}>
				<CircularProgress size={64} thickness={3} sx={{ color: '#FF6B35', position: 'absolute', inset: 0 }} />
				<CircularProgress size={44} thickness={3} sx={{ color: '#F7931E', position: 'absolute', top: 10, left: 10, animationDirection: 'reverse' }} />
			</div>
			<div className="text-14 font-bold" style={{ color: '#ea580c' }}>Placing homes on the map</div>
		</div>
	);
}

export default function EstatesMap({ items, activeId, near, radiusKm, userPoint, title = 'On this screen', footer, detail, loading = false }) {
	const placed = useMemo(
		() => items.map((it, i) => ({ ...it, n: i + 1 })).filter((it) => Number.isFinite(it.lat) && Number.isFinite(it.lng)),
		[items]
	);
	const points = useMemo(() => {
		const p = placed.map((it) => [it.lat, it.lng]);
		if (near?.point) p.push([near.point.lat, near.point.lng]);
		return p;
	}, [placed, near]);

	let minHeight = 240;
	if (detail) minHeight = 320;
	else if (footer) minHeight = 200;

	return (
		<div className="flex flex-col p-12" style={{ background: '#f3f4f6', height: 'calc(100vh - 72px)', overflowY: 'auto' }} data-testid="estates-map">
			<div className="flex-1 rounded-2xl overflow-hidden shadow-lg relative" style={{ minHeight }}>
				{loading && <MapLoading />}
				<MapContainer center={[9.0765, 7.3986]} zoom={6} scrollWheelZoom className="w-full h-full">
					<MapTiles />
					<Fit points={points} maxZoom={detail ? 16 : 14} />
					<NearbyOverlays near={near} radiusKm={radiusKm} userPoint={userPoint} />
					{placed.map((it) => detail ? (
						<Marker key={it.id} position={[it.lat, it.lng]} icon={pinIcon('🏠')}>
							<Popup>
								<div className="font-bold">{it.name}</div>
							</Popup>
						</Marker>
					) : (
						<Marker key={it.id} position={[it.lat, it.lng]} icon={numberedPin(it.n, activeId === it.id)} zIndexOffset={activeId === it.id ? 1000 : 0} />
					))}
				</MapContainer>
			</div>
			{!detail && <div className="mt-12 rounded-xl bg-white p-12 shadow-md" style={{ maxHeight: 150, overflowY: 'auto' }}>
				<div className="font-bold text-15 mb-4">{title}</div>
				{loading && [78, 64, 70].map((w, i) => <Skeleton key={i} variant="text" animation="wave" width={`${w}%`} height={18} sx={{ bgcolor: 'rgba(234,88,12,.1)' }} />)}
				{!loading && items.length === 0 && <div className="text-13" style={{ color: '#64748b' }}>Nothing to show yet.</div>}
				{!loading && items.map((it, i) => (
					<div key={it.id} className="flex items-center gap-8 py-2 text-13">
						<span className="inline-flex items-center justify-center rounded-full text-white font-bold" style={{ width: 20, height: 20, background: '#0f2a4a', fontSize: 11 }}>
							{i + 1}
						</span>
						<span className="truncate">{it.name}</span>
					</div>
				))}
			</div>}
			{footer}
		</div>
	);
}
