import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { labelIcon, NearbyOverlays } from 'src/app/main/zrootclient/shared-near/NearbyMapLayers';
import { DEFAULT_CENTER } from 'src/app/main/zrootclient/shared-near/nearby';

/** Keeps every pin (and the searched place) in view as results change. */
function FitPins({ points }) {
	const map = useMap();
	const key = points.join('|');
	useEffect(() => {
		if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom: 15 });
		else if (points.length === 1) map.setView(points[0], 13);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [key, map]);
	return null;
}

function SearchMap({ pins, point, radiusKm }) {
	const points = pins.map((p) => [p.lat, p.lng]);
	if (point) points.push([point.lat, point.lng]);
	return (
		<div className="afs-map">
			<MapContainer center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]} zoom={11} style={{ height: '100%', width: '100%' }}>
				<TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
				<FitPins points={points} />
				{point && <NearbyOverlays near={{ point }} radiusKm={radiusKm} />}
				{pins.map((p) => (
					<Marker key={p.key} position={[p.lat, p.lng]} icon={labelIcon(p.icon)}>
						<Popup>
							<b>{p.title}</b>
							<br />
							{p.sub}
							{p.to && (
								<>
									<br />
									<Link to={p.to}>Open →</Link>
								</>
							)}
						</Popup>
					</Marker>
				))}
			</MapContainer>
		</div>
	);
}

export default SearchMap;
