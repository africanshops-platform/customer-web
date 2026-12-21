import EmptyState from 'app/shared-components/empty/EmptyState';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Slider } from '@mui/material';
import { useGetEstate } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatesRepo';
import { PageSkeleton } from 'src/app/shared-components/loading';
import SaveHeart from './SaveHeart';
import EstateViewingPanel from './viewing/EstateViewingPanel';
import FollowEstate from './FollowEstate';
import EstatesShell from './EstatesShell';
import EstatesMap from './EstatesMap';
import InterestPanel from './InterestPanel';
import { STAGE_LABEL, availability, naira } from './estateLabels';
import { estatePoint } from './geo';
import { factsLine } from './homeFacts';

const SECTIONS = [
	{ key: 'homes', label: 'Homes and plots' },
	{ key: 'plan', label: 'Master plan' },
	{ key: 'gallery', label: 'Gallery and video' },
	{ key: 'amenities', label: 'Amenities' },
	{ key: 'location', label: 'Location' }
];
const label = { fontSize: 11, letterSpacing: '.06em', color: '#64748b', fontWeight: 700, margin: '18px 0 8px' };
const pill = (on) => ({
	background: on ? '#0f2a4a' : '#fff',
	color: on ? '#fff' : '#0f2a4a',
	border: '1px solid #e2e8f0',
	borderRadius: 999,
	padding: '8px 16px',
	fontSize: 14,
	fontWeight: 700
});

function Tile({ value, caption }) {
	return (
		<div className="rounded-xl px-16 py-8 text-center" style={{ background: 'rgba(255,255,255,.16)', backdropFilter: 'blur(6px)', minWidth: 92 }}>
			<div className="text-24 font-extrabold leading-tight">{value}</div>
			<div className="text-12" style={{ opacity: 0.9 }}>
				{caption}
			</div>
		</div>
	);
}

/** launch-75: one estate, built to screen 5 of the approved drawing (customer-estates-v2). Sold and let homes are never listed, only counted. */
export default function EstatePage() {
	const { slug } = useParams();
	const { data, isLoading, isError } = useGetEstate(slug);
	const estate = data?.data?.estate;
	const listings = useMemo(() => data?.data?.listings || [], [data]);
	const [section, setSection] = useState('homes');
	const [type, setType] = useState('');
	const [price, setPrice] = useState(null);
	const [hoverId, setHoverId] = useState(null);

	const typeName = (id) => (estate?.unitTypes || []).find((u) => u.id === id)?.name;
	const prices = listings.map((h) => Number(h.price)).filter(Boolean);
	const bounds = prices.length ? [Math.min(...prices), Math.max(...prices)] : [0, 0];
	const range = price || bounds;
	const shown = listings.filter((h) => (!type || h.unitTypeId === type) && (!price || (Number(h.price) >= price[0] && Number(h.price) <= price[1])));

	if (isLoading) return <PageSkeleton title="Loading this estate" body="cards" />;
	if (isError || !estate) {
		return (
			<EmptyState testId="estate-missing" variant="missing" title="This estate is not available" text="It may have been taken down, or the link is not right. Browse the estates that are open now." actionLabel="See all estates" to="/realestate/estates" />
		);
	}
	const photos = Array.isArray(estate.images) ? estate.images : [];
	const cover = photos[0]?.url;
	// RE-0 D3: the header must agree with the homes listed below, which carry the all-in price; the unit types' base price is only a fallback.
	const from = prices.length ? [bounds[0]] : (estate.unitTypes || []).map((u) => Number(u.priceFrom)).filter(Boolean);
	const entrance = estatePoint(estate);
	const countOf = (id) => listings.filter((h) => h.unitTypeId === id).length;

	const left = (
		<div data-testid="estate-filters">
			<div className="text-24 font-extrabold">Filter this estate</div>
			{(estate.unitTypes || []).length > 0 && (
				<>
					<div style={label}>HOME TYPE</div>
					<div className="flex flex-wrap gap-8">
						{estate.unitTypes.map((u) => (
							<button
								key={u.id}
								type="button"
								onClick={() => setType(type === u.id ? '' : u.id)}
								className="rounded-full px-12 py-6 text-13 font-semibold"
								style={{ background: type === u.id ? '#fff7ed' : '#fff', color: type === u.id ? '#c2410c' : '#334155', border: `1px solid ${type === u.id ? '#fb923c' : '#e2e8f0'}` }}
							>
								{u.name} · {countOf(u.id)}
							</button>
						))}
					</div>
				</>
			)}
			<div style={label}>PRICE</div>
			{bounds[1] > bounds[0] ? (
				<>
					<Slider size="small" value={range} min={bounds[0]} max={bounds[1]} onChange={(_, v) => setPrice(v)} sx={{ color: '#f97316' }} />
					<div className="text-13" style={{ color: '#64748b' }}>
						{naira(range[0])} to {naira(range[1])}
					</div>
				</>
			) : (
				<div className="text-13" style={{ color: '#64748b' }}>
					{bounds[0] ? `Homes here are ${naira(bounds[0])}` : 'No homes listed yet'}
				</div>
			)}
			<button
				type="button"
				onClick={() => {
					setType('');
					setPrice(null);
				}}
				className="w-full mt-24 py-12 rounded-full text-15 font-bold text-white"
				style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', boxShadow: '0 6px 16px rgba(234,88,12,.35)' }}
			>
				Show all homes
			</button>
		</div>
	);

	const mapItems = [
		...(entrance ? [{ id: `estate-${estate.id}`, name: `${estate.name} entrance`, lat: entrance.lat, lng: entrance.lng }] : []),
		...shown
			.map((h) => ({ id: h.id, name: `${h.plotLabel ? `Plot ${h.plotLabel} · ` : ''}${h.title}`, lat: parseFloat(h.latitude), lng: parseFloat(h.longitude) }))
			.filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lng))
	];

	return (
		<EstatesShell left={left} right={<EstatesMap items={mapItems} activeId={hoverId} footer={<InterestPanel estate={estate} />} />}>
			<Link to="/realestate/estates" className="text-14 font-semibold" style={{ color: '#ea580c', textDecoration: 'none' }}>
				‹ All estates
			</Link>

			<div
				className="relative overflow-hidden mt-8"
				style={{ borderRadius: 24, minHeight: 300, background: cover ? `center/cover url(${cover})` : 'linear-gradient(135deg,#1e3a5f,#0f2a4a 60%,#7c4a2d)', color: '#fff' }}
			>
				<div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(15,42,74,.05) 25%,rgba(15,42,74,.92) 100%)' }} />
				<div className="relative flex flex-col justify-end p-24" style={{ minHeight: 300 }}>
					<div className="flex gap-8 mb-8">
						<span className="rounded-full px-12 py-2 text-12 font-bold" style={{ background: '#f97316' }}>
							{STAGE_LABEL[estate.stage] || estate.stage}
						</span>
						<span className="rounded-full px-12 py-2 text-12 font-bold" style={{ background: '#fff', color: '#0f2a4a' }}>
							✔ Title checked
						</span>
					</div>
					<h1 className="text-36 font-extrabold leading-tight" data-testid="estate-title" style={{ color: '#fff' }}>
						{estate.name}
					</h1>
					<div className="text-15 mt-4" style={{ opacity: 0.95 }}>
						{estate.locationLabel}
						{estate.deliveryDate ? ` · delivery ${new Date(estate.deliveryDate).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}` : ''}
					</div>
					<div className="flex flex-wrap items-center gap-8 mt-12">
						<FollowEstate estateId={estate.id} />
						<EstateViewingPanel estate={estate} />
					</div>
					<div className="flex flex-wrap gap-8 mt-16">
						<Tile value={estate.availableCount} caption="available" />
						<Tile value={(estate.unitTypes || []).length} caption="home types" />
						{from.length > 0 && <Tile value={naira(Math.min(...from))} caption="from" />}
					</div>
					<span className="sr-only" data-testid="availability">
						{availability(estate)}
					</span>
				</div>
			</div>

			<div className="flex flex-wrap gap-8 mt-16">
				{SECTIONS.map((s) => (
					<button key={s.key} type="button" onClick={() => setSection(s.key)} style={pill(section === s.key)}>
						{s.label}
					</button>
				))}
			</div>

			{section === 'homes' && (
				<div className="mt-16">
					<div className="flex flex-wrap gap-8 mb-12">
						<button type="button" onClick={() => setType('')} style={pill(!type)}>
							All {listings.length}
						</button>
						{(estate.unitTypes || []).map((u) => (
							<button key={u.id} type="button" onClick={() => setType(type === u.id ? '' : u.id)} style={pill(type === u.id)}>
								{u.name} · {countOf(u.id)}
							</button>
						))}
					</div>
					{shown.length === 0 && (
						<div className="rounded-2xl bg-white">
							<EmptyState compact variant="search" title="No homes listed right now" text="Follow this estate and we will tell you when a home is added." />
						</div>
					)}
					{shown.map((h, i) => {
						const img = Array.isArray(h.listingImages) ? h.listingImages[0]?.url : null;
						return (
							<div
								key={h.id}
								data-testid="estate-home"
								onMouseEnter={() => setHoverId(h.id)}
								onMouseLeave={() => setHoverId(null)}
								className="flex gap-16 bg-white p-12 mb-12"
								style={{ borderRadius: 18, boxShadow: '0 2px 10px rgba(15,42,74,.08)' }}
							>
								<div style={{ width: 170, height: 140, borderRadius: 12, flex: 'none', background: img ? `center/cover url(${img})` : 'linear-gradient(135deg,#e2e8f0,#cbd5e1)' }} />
								<div className="flex-1 min-w-0">
									<span className="rounded-full px-10 py-2 text-12 font-bold" style={{ background: '#dcfce7', color: '#15803d' }}>
										Available
									</span>
									<div className="flex items-center gap-8 mt-6">
										<span className="inline-flex items-center justify-center rounded-full font-bold text-white" style={{ width: 20, height: 20, background: '#0f2a4a', fontSize: 11 }}>
											{entrance ? i + 2 : i + 1}
										</span>
										<span className="text-18 font-bold truncate">
											{h.plotLabel ? `Plot ${h.plotLabel} · ` : ''}
											{typeName(h.unitTypeId) || h.title}
										</span>
									</div>
									{!h.title.includes(typeName(h.unitTypeId) || '') && (
										<div className="text-13 mt-2" style={{ color: '#64748b' }}>
											{h.title}
										</div>
									)}
									<div className="text-13 mt-8" style={{ color: '#475569' }}>
										{factsLine(h)}
									</div>
								</div>
								<div className="flex flex-col items-end justify-between" style={{ minWidth: 150 }}>
									<div className="flex items-center gap-8">
										<div className="text-20 font-extrabold" style={{ color: '#c2410c' }}>
											{naira(h.price)}
										</div>
										<SaveHeart propertyId={h.id} size={32} />
									</div>
									<Link
										to={`/realestate/listings/${h.slug}/view`}
										className="rounded-full px-20 py-10 text-14 font-bold text-white text-center"
										style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', textDecoration: 'none', color: '#fff', minWidth: 130 }}
									>
										View home
									</Link>
								</div>
							</div>
						);
					})}
				</div>
			)}

			{section === 'plan' && (
				<div className="mt-16 rounded-2xl bg-white p-16">
					{estate.masterPlanImage ? <img src={estate.masterPlanImage} alt="Master plan" style={{ maxWidth: '100%', borderRadius: 12 }} /> : <span style={{ color: '#64748b' }}>The company has not added a master plan yet.</span>}
				</div>
			)}

			{section === 'gallery' && (
				<div className="mt-16 rounded-2xl bg-white p-16">
					{photos.length === 0 && !estate.videoUrl && <span style={{ color: '#64748b' }}>No photos or video yet.</span>}
					<div className="grid gap-12 grid-cols-1 sm:grid-cols-2">
						{photos.map((p) => (
							<img key={p.public_id || p.url} src={p.url} alt="" style={{ width: '100%', borderRadius: 12 }} />
						))}
					</div>
					{estate.videoUrl && (
						<a href={estate.videoUrl} target="_blank" rel="noreferrer" className="inline-block mt-12 font-bold" style={{ color: '#ea580c', textDecoration: 'none' }}>
							▶ Watch the video tour
						</a>
					)}
				</div>
			)}

			{section === 'amenities' && (
				<div className="mt-16 rounded-2xl bg-white p-16">
					{estate.story && <p className="mb-12">{estate.story}</p>}
					<div className="flex flex-wrap gap-8">
						{(estate.amenities || []).map((a) => (
							<span key={a} className="rounded-full px-14 py-6 text-14" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
								{a}
							</span>
						))}
						{(estate.amenities || []).length === 0 && <span style={{ color: '#64748b' }}>No amenities listed yet.</span>}
					</div>
				</div>
			)}

			{section === 'location' && (
				<div className="mt-16 rounded-2xl bg-white p-16">
					<div className="font-bold">📍 {estate.locationLabel}</div>
					<p className="text-14 mt-4" style={{ color: '#64748b' }}>
						The map on the right marks the estate entrance. Homes that are no longer available are never shown on it.
					</p>
				</div>
			)}
		</EstatesShell>
	);
}
