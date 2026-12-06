import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useGetAllEstateProperties from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatePropertiesRepo';
import { useGetEstates } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatesRepo';
import { PageSkeleton } from 'src/app/shared-components/loading';
import EmptyState from 'app/shared-components/empty/EmptyState';
import NearMeBar from '../../shared-near/NearMeBar';
import useNearMe from '../../shared-near/useNearMe';
import EstatesShell from './EstatesShell';
import EstatesMap, { homeMapItem } from './EstatesMap';
import { EstateCard } from './EstatesPage';
import { HomeCard } from './browse/HomesBrowse';
import { HOME_TYPES } from './browse/FindAHome';
import { estatePoint } from './geo';

const BUDGETS = [['', 'Any'], ['50000000', 'Up to ₦50m'], ['100000000', 'Up to ₦100m'], ['250000000', 'Up to ₦250m'], ['500000000', 'Up to ₦500m']];
const select = { background: 'transparent', fontWeight: 700, fontSize: 15, width: '100%' };

/** The few links down the left side of the Discover screen (drawing 1's top bar). */
function LeftNav() {
	const items = [
		['Discover', '/realestate', true],
		['Estates', '/realestate/estates'],
		['Buy', '/realestate/listings?use=SALE'],
		['Rent', '/realestate/listings?use=RENT'],
		['Saved homes', '/realestate/saved-homes'],
		['My journey', '/realestate/my-inspection-schedules']
	];
	return (
		<div data-testid="discover-nav">
			<div className="text-22 font-extrabold mb-8">AfricanShops Homes</div>
			{items.map(([label, to, on]) => (
				<Link key={label} to={to} className="block rounded-xl px-12 py-10 mb-4 text-15 font-bold" style={{ background: on ? '#0f2a4a' : '#fff', color: on ? '#fff' : '#0f2a4a', textDecoration: 'none' }}>
					{label}
				</Link>
			))}
		</div>
	);
}

/** The big search: I want to / where / type / budget, then Search opens Browse with those filters. */
function HeroSearch({ cover }) {
	const navigate = useNavigate();
	const [use, setUse] = useState('SALE');
	const [where, setWhere] = useState('');
	const [type, setType] = useState('');
	const [max, setMax] = useState('');
	const go = (e) => {
		e.preventDefault();
		const q = new URLSearchParams({ use });
		if (where.trim()) q.set('q', where.trim());
		if (type) q.set('type', type);
		if (max) q.set('max', max);
		navigate(`/realestate/listings?${q}`);
	};
	const cell = { flex: 1, padding: '8px 14px', borderRight: '1px solid #e2e8f0', minWidth: 130 };
	const cap = { fontSize: 10, letterSpacing: '.06em', color: '#64748b', fontWeight: 700 };
	return (
		<div className="relative overflow-hidden" style={{ borderRadius: 24, background: cover ? `center/cover url(${cover})` : 'linear-gradient(135deg,#1e3a5f,#0f2a4a 60%,#7c4a2d)', minHeight: 330 }} data-testid="discover-hero">
			<div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(15,42,74,.15),rgba(15,42,74,.88))' }} />
			<div className="relative p-24 flex flex-col justify-end" style={{ minHeight: 330, color: '#fff' }}>
				<span className="self-start rounded-full px-12 py-2 text-12 font-bold mb-8" style={{ background: '#f97316' }}>Presales now open</span>
				<h1 className="text-36 font-extrabold leading-tight" style={{ color: '#fff' }}>Own a piece of Africa, from wherever you are</h1>
				<p className="text-15 mt-4 mb-16" style={{ opacity: 0.95 }}>Estates and homes for sale and rent, with the title checked before an estate goes public.</p>
				<form onSubmit={go} className="flex flex-wrap items-stretch rounded-2xl overflow-hidden" style={{ background: '#fff', color: '#0f2a4a' }}>
					<label style={cell}>
						<span style={cap}>I WANT TO</span>
						<select aria-label="I want to" value={use} onChange={(e) => setUse(e.target.value)} style={select}>
							<option value="SALE">Buy</option>
							<option value="RENT">Rent</option>
						</select>
					</label>
					<label style={cell}>
						<span style={cap}>WHERE</span>
						<input aria-label="Where" value={where} onChange={(e) => setWhere(e.target.value)} placeholder="City or area" style={{ ...select, outline: 'none' }} />
					</label>
					<label style={cell}>
						<span style={cap}>TYPE</span>
						<select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)} style={select}>
							<option value="">Any home</option>
							{HOME_TYPES.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
						</select>
					</label>
					<label style={{ ...cell, borderRight: 'none' }}>
						<span style={cap}>BUDGET</span>
						<select aria-label="Budget" value={max} onChange={(e) => setMax(e.target.value)} style={select}>
							{BUDGETS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
						</select>
					</label>
					<button type="submit" data-testid="discover-search" className="font-extrabold text-16 px-24 py-12 m-8 rounded-xl" style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', color: '#fff' }}>🔍 Search</button>
				</form>
			</div>
		</div>
	);
}

const CHIPS = [
	['✨ All', '/realestate/listings'],
	['🏘️ Estates', '/realestate/estates'],
	['🚀 Presales', '/realestate/estates'],
	['🏡 Houses', '/realestate/listings?type=HOUSE'],
	['🏢 Apartments', '/realestate/listings?type=APARTMENT'],
	['🌱 Land', '/realestate/listings?type=LAND'],
	['🏬 Shops and offices', '/realestate/listings?type=SHOP_OFFICE']
];

/** Drawing screen 1: the new front door. Search first, then estates and homes worth stopping for. */
export default function DiscoverPage() {
	const nm = useNearMe(undefined, { autoStart: false });
	const estatesQ = useGetEstates({ limit: 6 });
	const homesQ = useGetAllEstateProperties({ limit: 4, ...(nm.nearParams || {}) });
	const estates = useMemo(() => (estatesQ.data?.data?.estates || []).slice(0, 3), [estatesQ.data]);
	const homes = useMemo(() => homesQ.data?.data?.propertyListings || [], [homesQ.data]);
	const [hoverId, setHoverId] = useState(null);

	const items = [
		...estates.map((e) => ({ id: e.id, name: e.name, image: e.images?.[0]?.url, to: `/realestate/estates/${e.slug}`, ...(estatePoint(e) || {}) })),
		...homes.map(homeMapItem)
	];
	const right = <EstatesMap loading={estatesQ.isLoading || homesQ.isLoading} items={items} activeId={hoverId} near={nm.near} radiusKm={nm.radiusKm} userPoint={nm.gps.position} footer="Areas only for standalone homes." />;
	const cover = estates[0]?.images?.[0]?.url;

	let body;
	if (estatesQ.isLoading || homesQ.isLoading) body = <PageSkeleton title="Opening AfricanShops Homes" body="cards" />;
	else
		body = (
			<>
				<HeroSearch cover={cover} />
				<div className="flex flex-wrap gap-8 my-16" data-testid="discover-chips">
					{CHIPS.map(([text, to], i) => (
						<Link key={text} to={to} className="rounded-full px-16 py-8 text-14 font-bold" style={{ background: i === 0 ? '#0f2a4a' : '#fff', color: i === 0 ? '#fff' : '#0f2a4a', border: '1px solid #e2e8f0', textDecoration: 'none' }}>{text}</Link>
					))}
				</div>

				<div className="flex items-center justify-between mt-8 mb-8">
					<div className="text-22 font-extrabold">Estates to watch</div>
					<Link to="/realestate/estates" className="text-14 font-bold" style={{ color: '#c2410c', textDecoration: 'none' }}>See all estates →</Link>
				</div>
				{estates.length === 0 ? (
					<div className="rounded-2xl bg-white"><EmptyState compact variant="missing" title="No estates open yet" text="Estates appear once a company releases one and our team has checked its title." /></div>
				) : (
					<div className="grid gap-16 grid-cols-1 md:grid-cols-3" data-testid="discover-estates">
						{estates.map((e, i) => <EstateCard key={e.id} estate={e} index={i} onHover={setHoverId} />)}
					</div>
				)}

				<div className="flex items-center justify-between mt-24 mb-8">
					<div className="text-22 font-extrabold">Fresh on the market</div>
					<Link to="/realestate/listings" className="text-14 font-bold" style={{ color: '#c2410c', textDecoration: 'none' }}>Browse homes →</Link>
				</div>
				{homes.length === 0 ? (
					<div className="rounded-2xl bg-white"><EmptyState compact variant="search" title={nm.near ? 'No homes near you yet' : 'No homes listed yet'} text="Try a wider distance, or browse every home." actionLabel="Browse homes" to="/realestate/listings" /></div>
				) : (
					<div className="grid gap-16 grid-cols-1 md:grid-cols-2" data-testid="discover-homes">
						{homes.map((h, i) => <HomeCard key={h.id} home={h} n={estates.length + i + 1} onHover={setHoverId} />)}
					</div>
				)}
			</>
		);

	return (
		<EstatesShell left={<LeftNav />} right={right}>
			<div className="rounded-2xl mb-12" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
				<NearMeBar near={nm.near} radiusKm={nm.radiusKm} status={nm.gps.status} total={homes.length} isLoading={homesQ.isLoading} onUseMyLocation={nm.useMyLocation} onPickPlace={nm.pickPlace} onRadius={nm.changeRadius} onClear={nm.clear} />
			</div>
			{body}
		</EstatesShell>
	);
}
