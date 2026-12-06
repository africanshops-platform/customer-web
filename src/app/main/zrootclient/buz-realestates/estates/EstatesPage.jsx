import EmptyState from 'app/shared-components/empty/EmptyState';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Slider } from '@mui/material';
import { useGetEstates, useListingMerchants } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatesRepo';
import { PageSkeleton } from 'src/app/shared-components/loading';
import useUrlFilters from './useUrlFilters';
import DirectorySwitch from '../../shared-directory/DirectorySwitch';
import MerchantsPanel from './browse/MerchantsPanel';
import NearMeBar from '../../shared-near/NearMeBar';
import useNearMe from '../../shared-near/useNearMe';
import EstatesShell from './EstatesShell';
import EstatesMap from './EstatesMap';
import { STAGE_LABEL, availability, cheapest, naira } from './estateLabels';
import { distanceKm, estatePoint } from './geo';

const STAGES = [
	{ value: '', label: 'All estates' },
	{ value: 'PRESALE', label: 'Presales' },
	{ value: 'BUILDING', label: 'Being built' },
	{ value: 'READY', label: 'Ready to move in' }
];
const STAGE_COLOUR = { PRESALE: '#f97316', BUILDING: '#d97706', READY: '#f97316' };

const field = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 12px', width: '100%', fontSize: 14 };
const label = { fontSize: 11, letterSpacing: '.06em', color: '#64748b', fontWeight: 700, margin: '16px 0 6px' };

export function EstateCard({ estate, index, onHover }) {
	const photo = Array.isArray(estate.images) ? estate.images[0]?.url : null;
	const from = cheapest(estate);
	const total = estate.totalUnits || 0;
	const share = total > 0 ? Math.min(100, Math.round((estate.availableCount / total) * 100)) : 0;
	return (
		<Link
			to={`/realestate/estates/${estate.slug}`}
			data-testid="estate-card"
			onMouseEnter={() => onHover?.(estate.id)}
			onMouseLeave={() => onHover?.(null)}
			className="relative block overflow-hidden"
			style={{
				color: '#fff',
				textDecoration: 'none',
				borderRadius: 20,
				minHeight: 320,
				background: photo ? `center/cover url(${photo})` : 'linear-gradient(135deg,#1e3a5f,#0f2a4a 60%,#7c4a2d)',
				boxShadow: '0 6px 20px rgba(15,42,74,.18)'
			}}
		>
			<div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(15,42,74,0) 30%,rgba(15,42,74,.92) 100%)' }} />
			<div className="relative flex flex-col justify-end h-full p-16" style={{ minHeight: 320 }}>
				<div className="flex flex-wrap gap-6 mb-8">
					<span className="rounded-full px-10 py-4 text-12 font-bold whitespace-nowrap leading-none" style={{ background: STAGE_COLOUR[estate.stage] || '#f97316', color: '#fff' }}>
						{STAGE_LABEL[estate.stage] || estate.stage}
					</span>
					<span className="rounded-full px-10 py-4 text-12 font-bold whitespace-nowrap leading-none" style={{ background: '#fff', color: '#0f2a4a' }}>
						✔ Title checked
					</span>
				</div>
				<div className="flex items-start gap-8">
					<span className="inline-flex items-center justify-center rounded-full font-bold" style={{ flex: '0 0 22px', width: 22, height: 22, marginTop: 4, background: '#fff', color: '#0f2a4a', fontSize: 12 }}>
						{index + 1}
					</span>
					<span className="text-24 font-extrabold leading-tight min-w-0" style={{ overflowWrap: 'anywhere' }}>{estate.name}</span>
				</div>
				<div className="text-14 mt-4" style={{ opacity: 0.92 }}>
					📍 {estate.locationLabel}
					{from ? ` · from ${naira(from)}` : ''}
				</div>
				<div className="mt-12 rounded-full overflow-hidden" style={{ height: 6, background: 'rgba(255,255,255,.3)' }}>
					<div style={{ width: `${share}%`, height: '100%', background: '#f97316' }} />
				</div>
				<div className="text-14 mt-6 font-semibold">{availability(estate)}</div>
			</div>
		</Link>
	);
}

/** launch-75: All estates, built to screen 4 of the approved drawing (customer-estates-v2): filters, near-me bar, stage pills, photo cards, map. */
export default function EstatesPage() {
	// the filters live in the address (?stage=PRESALE&q=palm&state=Lagos&price=30000000-90000000), so a reload keeps them
	const [urlFilters, setUrlFilters] = useUrlFilters(['stage', 'q', 'state', 'price']);
	const { stage, q, state } = urlFilters;
	const setStage = (v) => setUrlFilters({ stage: v });
	const setQ = (v) => setUrlFilters({ q: v });
	const setState = (v) => setUrlFilters({ state: v });
	const priceParts = urlFilters.price.split('-').map(Number);
	const price = priceParts.length === 2 && priceParts.every(Number.isFinite) ? priceParts : null;
	const setPrice = (v) => setUrlFilters({ price: v ? `${Math.round(v[0])}-${Math.round(v[1])}` : '' });
	const [hoverId, setHoverId] = useState(null);
	const nm = useNearMe(undefined, { autoStart: false });
	const merchantsQ = useListingMerchants(nm.nearParams || {}); // the Shops tab shows real estate companies only
	const { data, isLoading, isError } = useGetEstates({ limit: 50 });
	const all = useMemo(() => data?.data?.estates || [], [data]);

	const bounds = useMemo(() => {
		const prices = all.map(cheapest).filter(Boolean);
		return prices.length ? [Math.min(...prices), Math.max(...prices)] : [0, 0];
	}, [all]);
	const range = price || bounds;
	const states = useMemo(() => [...new Set(all.map((e) => e.propertyState).filter(Boolean))].sort(), [all]);

	const matches = (e, ignoreStage) => {
		if (!ignoreStage && stage && e.stage !== stage) return false;
		if (q && !`${e.name} ${e.locationLabel}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
		if (state && e.propertyState !== state) return false;
		const from = cheapest(e);
		if (price && from && (from < price[0] || from > price[1])) return false;
		if (nm.near?.point) {
			const p = estatePoint(e);
			if (!p || distanceKm(nm.near.point, p) > nm.radiusKm) return false;
		}
		return true;
	};
	const shown = all.filter((e) => matches(e));
	const countFor = (s) => all.filter((e) => matches(e, true) && (!s || e.stage === s)).length;
	const reset = () => {
		setUrlFilters({ stage: '', q: '', state: '', price: '' });
		nm.clear();
	};

	const left = (
		<div data-testid="estates-filters">
			<div className="flex items-center justify-between">
				<div className="text-24 font-extrabold">Find an estate</div>
				<button type="button" onClick={reset} className="text-13 font-semibold" style={{ color: '#ea580c' }}>
					↻ Reset
				</button>
			</div>
			<input style={{ ...field, marginTop: 14 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Search by name or place" />
			<div style={label}>LOCATION</div>
			<select style={field} value={state} onChange={(e) => setState(e.target.value)}>
				<option value="">All states</option>
				{states.map((s) => (
					<option key={s} value={s}>
						{s}
					</option>
				))}
			</select>
			<div style={label}>PRICE (FROM)</div>
			{bounds[1] > bounds[0] ? (
				<>
					<Slider size="small" value={range} min={bounds[0]} max={bounds[1]} onChange={(_, v) => setPrice(v)} sx={{ color: '#f97316' }} />
					<div className="flex justify-between text-13 font-bold" style={{ color: '#334155' }}>
						<span>{naira(range[0])}</span>
						<span>{naira(range[1])}</span>
					</div>
				</>
			) : (
				<div className="text-13" style={{ color: '#64748b' }}>
					{bounds[0] ? `All homes start at ${naira(bounds[0])}` : 'Prices appear when estates list home types.'}
				</div>
			)}
			<div style={label}>STAGE</div>
			<div className="flex flex-wrap gap-8">
				{STAGES.slice(1).map((s) => (
					<button
						key={s.value}
						type="button"
						onClick={() => setStage(stage === s.value ? '' : s.value)}
						className="rounded-full px-12 py-6 text-13 font-semibold"
						style={{ background: stage === s.value ? '#fff7ed' : '#fff', color: stage === s.value ? '#c2410c' : '#334155', border: `1px solid ${stage === s.value ? '#fb923c' : '#e2e8f0'}` }}
					>
						{s.label}
					</button>
				))}
			</div>
		</div>
	);

	const right = (
		<EstatesMap
			items={shown.map((e) => {
				const p = estatePoint(e);
				return { id: e.id, name: e.name, lat: p?.lat, lng: p?.lng };
			})}
			activeId={hoverId}
			near={nm.near}
			radiusKm={nm.radiusKm}
			userPoint={nm.gps.position}
		/>
	);

	return (
		<EstatesShell left={left} right={right}>
			<Link to="/realestate/listings" className="text-14 font-semibold" style={{ color: '#ea580c', textDecoration: 'none' }}>
				‹ Back to homes
			</Link>
			<h1 className="text-32 font-extrabold mt-4">Estates</h1>
			<p className="mb-12" style={{ color: '#64748b' }}>
				Estates and presales from real estate companies. Each one has its title documents checked by our team before it goes public.
			</p>
			<div className="rounded-2xl mb-12" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
				<NearMeBar
					near={nm.near}
					radiusKm={nm.radiusKm}
					status={nm.gps.status}
					total={shown.length}
					isLoading={isLoading}
					onUseMyLocation={nm.useMyLocation}
					onPickPlace={nm.pickPlace}
					onRadius={nm.changeRadius}
					onClear={nm.clear}
				/>
			</div>
			{/* eslint-disable-next-line react/no-unstable-nested-components */}
			<DirectorySwitch itemsLabel="Estates" shopsCount={merchantsQ.data?.data?.total} shopsPanel={({ words, setWords }) => <MerchantsPanel words={words} onFind={setWords} nearParams={nm.nearParams} />}>
				<div className="flex flex-wrap gap-8 my-12">
					{STAGES.map((s) => (
						<button
							key={s.value}
							type="button"
							onClick={() => setStage(s.value)}
							className="rounded-full px-16 py-8 text-14 font-bold"
							style={{ background: stage === s.value ? '#0f2a4a' : '#fff', color: stage === s.value ? '#fff' : '#0f2a4a', border: '1px solid #e2e8f0' }}
						>
							{isLoading ? s.label : `${s.label} ${countFor(s.value)}`}
						</button>
					))}
				</div>
				{isLoading && <PageSkeleton title="Loading estates" body="cards" />}
				{isError && <p style={{ color: '#b91c1c' }}>Could not load estates. Try again in a moment.</p>}
				{!isLoading && !isError && shown.length === 0 && (
					<div className="rounded-2xl bg-white" data-testid="no-estates">
						<EmptyState variant="search" title="No estates match" text="Estates appear here once a company has released one and our team has checked its title. Try clearing a filter." />
					</div>
				)}
				<div className="grid gap-16 grid-cols-1 md:grid-cols-2">
					{shown.map((e, i) => (
						<EstateCard key={e.id} estate={e} index={i} onHover={setHoverId} />
					))}
				</div>
			</DirectorySwitch>
		</EstatesShell>
	);
}
