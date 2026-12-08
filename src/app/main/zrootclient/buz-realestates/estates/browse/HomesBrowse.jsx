import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useInfiniteEstateProperties } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatePropertiesRepo';
import useGetUserAppSetting from 'app/configs/data/server-calls/auth/userapp/a_userapp_settings/useAppSettingDomain';
import { useCreateAlert } from 'app/configs/data/server-calls/auth/userapp/a_estates/useShortlistRepo';
import EmptyState from 'app/shared-components/empty/EmptyState';
import { PageSkeleton } from 'src/app/shared-components/loading';
import ClienttErrorPage from '../../../components/ClienttErrorPage';
import ServiceStatusLandingPage from '../../../aapp-settings-from-admin/ServiceStatusLandingPage';
import MerchantsPanel from './MerchantsPanel';
import { EstateCard } from '../EstatesPage';
import { useGetEstates } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatesRepo';
import EstatesLoadingShell from '../EstatesLoadingShell';
import { useListingMerchants } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatesRepo';
import DirectorySwitch from '../../../shared-directory/DirectorySwitch';
import NearMeBar from '../../../shared-near/NearMeBar';
import useNearMe from '../../../shared-near/useNearMe';
import InfiniteList, { PAGE_SIZE } from 'app/shared-components/infinite/InfiniteList';
import FindAHome, { FILTER_PARAMS, formFromParams, formToParams, HOME_TYPES, MAX_PRICE } from './FindAHome';
import EstatesShell from '../EstatesShell';
import EstatesMap, { homeMapItem } from '../EstatesMap';
import SaveHeart from '../SaveHeart';
import { naira, companySlug } from '../estateLabels';

const DAY = 24 * 3600 * 1000;
const area = (l) => [l.propertyLgaName, l.propertyStateName].filter(Boolean).join(', ');

/** The tag on a card's photo (drawing 2): New, In an estate, or For sale / For rent. */
function tagOf(home) {
	if (Date.now() - new Date(home.createdAt).getTime() < 14 * DAY) return { text: 'New', bg: '#f97316', color: '#fff' };
	if (home.estateId) return { text: 'In an estate', bg: '#e0f2fe', color: '#075985' };
	return { text: home.propertyUseCase === 'RENT' ? 'For rent' : 'For sale', bg: '#fff', color: '#0f2a4a' };
}

export function HomeCard({ home, n, onHover }) {
	const tag = tagOf(home);
	const photo = home.listingImages?.[0]?.url;
	return (
		<Link
			to={`/realestate/listings/${home.slug}/view`}
			data-testid="home-card"
			onMouseEnter={() => onHover(home.id)}
			onMouseLeave={() => onHover(null)}
			className="block overflow-hidden relative"
			style={{ background: '#fff', borderRadius: 20, boxShadow: '0 4px 16px rgba(15,42,74,.12)', textDecoration: 'none', color: '#0f2a4a' }}
		>
			<div style={{ height: 170, background: photo ? `center/cover url(${photo})` : '#e2e8f0' }}>
				<span className="absolute rounded-full px-10 py-2 text-12 font-bold" style={{ top: 10, left: 10, background: tag.bg, color: tag.color }}>{tag.text}</span>
				<div className="absolute" style={{ top: 8, right: 8 }}>
					<SaveHeart propertyId={home.id} size={32} />
				</div>
			</div>
			<div className="p-14">
				<div className="text-20 font-extrabold" style={{ color: '#c2410c' }}>{naira(home.price)}</div>
				<div className="flex items-center gap-8 mt-2">
					<span className="inline-flex items-center justify-center rounded-full text-12 font-bold" style={{ width: 22, height: 22, background: '#0f2a4a', color: '#fff', flex: 'none' }}>{n}</span>
					<span className="text-16 font-extrabold truncate">{home.title}</span>
				</div>
				<div className="text-13 mt-2" style={{ color: '#64748b' }}>📍 {area(home) || 'Area on the map'}</div>
				<div className="text-13 mt-8 pt-8" style={{ color: '#475569', borderTop: '1px solid #f1f5f9' }}>
					🛏 {home.roomCount} · 🛁 {home.bathroomCount}{home.sqmArea ? ` · 📏 ${home.sqmArea} m²` : ''}
				</div>
			</div>
		</Link>
	);
}

/** "Alert me for this search": saves the filters in use as an alert (shown on Saved homes). */
function AlertButton({ filters }) {
	const create = useCreateAlert();
	const body = { kind: 'SEARCH', text: filters.title, useCase: filters.propertyUseCase, minPrice: filters.minPrice, maxPrice: filters.maxPrice, rooms: filters.roomCount, propertyState: filters.propertyState, propertyLga: filters.propertyLga };
	const any = body.text || body.useCase || body.minPrice || body.maxPrice || body.rooms || body.propertyState || body.propertyLga;
	return (
		<button type="button" data-testid="alert-search" disabled={!any || create.isLoading} onClick={() => create.mutate(body)} className="rounded-full px-14 py-6 text-13 font-bold" style={{ border: '1px solid #fb923c', color: '#c2410c', background: '#fff7ed', opacity: any ? 1 : 0.5 }}>
			{create.isLoading ? 'Saving' : '🔔 Alert me for this search'}
		</button>
	);
}

/** The filters in use as chips (drawing 2), each with an ✕ that removes just that one. */
function FilterChips({ form, setForm }) {
	const chips = [];
	const clear = (patch) => setForm((f) => ({ ...f, ...patch }));
	if (form.keyword) chips.push(['kw', `“${form.keyword}”`, { keyword: '' }]);
	if (form.propertyUseCase) chips.push(['use', form.propertyUseCase === 'RENT' ? 'For rent' : 'For sale', { propertyUseCase: '' }]);
	if (form.priceRange[0] > 0 || form.priceRange[1] < MAX_PRICE) chips.push(['price', `${naira(form.priceRange[0])} to ${form.priceRange[1] >= MAX_PRICE ? 'any' : naira(form.priceRange[1])}`, { priceRange: [0, MAX_PRICE] }]);
	if (form.roomCount) chips.push(['rooms', `${form.roomCount}+ rooms`, { roomCount: '' }]);
	if (form.sittingroomCount) chips.push(['sit', `${form.sittingroomCount}+ sitting rooms`, { sittingroomCount: '' }]);
	if (form.propertyType) chips.push(['type', HOME_TYPES.find(([v]) => v === form.propertyType)?.[1], { propertyType: '' }]);
	if (form.inEstate) chips.push(['estate', 'In an estate', { inEstate: false }]);
	if (form.state || form.country) chips.push(['loc', `📍 ${form.locationLabel || 'Chosen area'}`, { country: '', state: '', lga: '', district: '' }]);
	if (!chips.length) return null;
	return (
		<div className="flex flex-wrap gap-8 mb-12" data-testid="filter-chips">
			{chips.map(([key, text, patch]) => (
				<button key={key} type="button" onClick={() => clear(patch)} aria-label={`Remove ${text}`} className="rounded-full px-12 py-6 text-13 font-bold" style={{ background: '#0f2a4a', color: '#fff' }}>
					{text} ✕
				</button>
			))}
		</div>
	);
}


/** On a company's profile: the estates it owns, each leading to the homes inside it. The homes below include its standalone homes. */
function CompanyEstates({ shopId, company }) {
	const { data } = useGetEstates({ merchant: shopId, limit: 12 });
	const estates = data?.data?.estates || [];
	if (estates.length === 0) return null;
	return (
		<div className="mb-16" data-testid="company-estates">
			<div className="text-20 font-extrabold mb-8">Estates by {company || 'this company'}</div>
			<div className="grid gap-16 grid-cols-1 md:grid-cols-2">
				{estates.map((e, i) => <EstateCard key={e.id} estate={e} index={i} />)}
			</div>
			<div className="text-20 font-extrabold mt-20 mb-4">All homes from {company || 'this company'}</div>
			<div className="text-13" style={{ color: '#64748b' }}>Homes inside the estates above and standalone homes.</div>
		</div>
	);
}

function ActiveBrowse() {
	const [homeSearch, setHomeSearch] = useSearchParams();
	// a company is named by its readable slug (?company=kano-nassarawa-gra-properties); an old ?shop=<id> link still works
	const companyParam = homeSearch.get('company');
	const allMerchants = useListingMerchants({}).data?.data?.merchants;
	const companyMatch = (allMerchants || []).find((m) => (companyParam ? companySlug(m.name) === companySlug(companyParam) : m.id === homeSearch.get('shop')));
	const companyPending = !!companyParam && !allMerchants; // the list that turns the slug into an id is still loading
	const shopId = companyMatch?.id || (companyParam ? (allMerchants ? 'unknown-company' : null) : homeSearch.get('shop'));
	const companyName = companyMatch?.name || (companyParam ? null : homeSearch.get('company'));
	// the filters come from the address (the Discover search sends the same names) and are written back to it as they change
	const [form, setForm] = useState(() => formFromParams(homeSearch));
	const [filters, setFilters] = useState({});
	const [hoverId, setHoverId] = useState(null);
	const nm = useNearMe();

	const merchantsQ = useListingMerchants(nm.nearParams || {}); // the Merchants badge; the panel asks again with its own search words
	const query = useMemo(() => ({ ...filters, ...(nm.nearParams || {}) }), [filters, nm.nearParams]);
	const { data, isLoading, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteEstateProperties(query, PAGE_SIZE);
	const homes = useMemo(() => (data?.pages || []).flatMap((p) => p?.data?.propertyListings || []), [data]);
	const total = data?.pages?.[0]?.data?.pagination?.total || 0;

	// keep the address in step with the form (replace, so Back does not step through every click); other parameters (shop, view, find) stay
	useEffect(() => {
		setHomeSearch(
			(prev) => {
				const next = new URLSearchParams(prev);
				[...Object.values(FILTER_PARAMS), 'min', 'max', 'estate'].forEach((k) => next.delete(k));
				Object.entries(formToParams(form)).forEach(([k, v]) => next.set(k, v));
				return next.toString() === prev.toString() ? prev : next;
			},
			{ replace: true }
		);
	}, [form, setHomeSearch]);

	// the form becomes the query (the keyword waits half a second); only fields the listings route reads are sent
	useEffect(() => {
		if (companyPending) return undefined;
		const f = form;
		const t = setTimeout(() => {
			const next = shopId ? { shop: shopId } : {};
			if (f.keyword) next.title = f.keyword;
			if (f.propertyUseCase) next.propertyUseCase = f.propertyUseCase;
			if (f.country) next.propertyCountry = f.country;
			if (f.state) next.propertyState = f.state;
			if (f.lga) next.propertyLga = f.lga;
			if (f.priceRange[0] > 0) next.minPrice = f.priceRange[0];
			if (f.priceRange[1] < MAX_PRICE) next.maxPrice = f.priceRange[1];
			if (f.roomCount) next.roomCount = f.roomCount;
			if (f.sittingroomCount) next.sittingroomCount = f.sittingroomCount;
			if (f.propertyType === 'LAND') next.propertyType = 'LAND';
			else if (f.propertyType) next.homeKind = f.propertyType;
			if (f.inEstate) next.inEstate = true;
			if (f.sort) next.sort = f.sort;
			setFilters(next);
		}, f.keyword ? 500 : 0);
		return () => clearTimeout(t);
	}, [form, shopId, companyPending]);

	const items = homes.map(homeMapItem);
	const left = <FindAHome form={form} setForm={setForm} onRegionCenter={nm.applyRegion} matches={isLoading ? undefined : total} />;
	const right = <EstatesMap loading={isLoading} items={items} activeId={hoverId} near={nm.near} radiusKm={nm.radiusKm} userPoint={nm.gps.position} footer="Areas only for standalone homes." />;

	let body;
	if (isLoading) body = <PageSkeleton title="Loading homes" body="cards" />;
	else if (isError) body = <ClienttErrorPage message="We could not load the homes." onRetry={refetch} onBack={() => window.history.back()} />;
	else if (homes.length === 0) body = <div className="rounded-2xl bg-white"><EmptyState variant="search" title="No homes match" text="Try a wider price, fewer rooms, or clear the filters on the left." /></div>;
	else
		body = (
			<>
				<div className="grid gap-16 grid-cols-1 md:grid-cols-2">
					{homes.map((h, i) => <HomeCard key={h.id} home={h} n={i + 1} onHover={setHoverId} />)}
				</div>
				<InfiniteList hasNextPage={hasNextPage} isFetchingNextPage={isFetchingNextPage} fetchNextPage={fetchNextPage} shown={homes.length} total={total} restoreKey={`browse:${JSON.stringify(query)}`} />
			</>
		);

	const stickyTop = (
		<>
			<Link to="/realestate/estates" data-testid="estates-link" className="flex items-center justify-between rounded-xl px-16 py-10 mb-12" style={{ background: '#fff7ed', color: '#c2410c', fontWeight: 600, textDecoration: 'none' }}>
				<span>🏘️ Estates and presales, with the title checked before they go public</span>
				<span>See all estates →</span>
			</Link>
			{shopId && (
				<div className="flex items-center justify-between rounded-xl px-16 py-10 mb-12" style={{ background: '#0f2a4a', color: '#fff' }} data-testid="company-banner">
					<span className="font-bold">Homes from {companyName || 'this company'}</span>
					<Link to="/realestate/listings" className="text-13 font-bold" style={{ color: '#fdba74', textDecoration: 'none' }}>✕ Show all homes</Link>
				</div>
			)}
			<div className="rounded-2xl mb-12" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
				<NearMeBar near={nm.near} radiusKm={nm.radiusKm} status={nm.gps.status} total={total} isLoading={isLoading} onUseMyLocation={nm.useMyLocation} onPickPlace={nm.pickPlace} onRadius={nm.changeRadius} onClear={nm.clear} />
			</div>
		</>
	);
	const toolbarRow = (
		<>
				<div className="flex flex-wrap items-center justify-between gap-8 my-12">
					<div className="text-20 font-extrabold" data-testid="homes-count">{isLoading ? 'Finding homes' : `${total} ${total === 1 ? 'home' : 'homes'}${nm.near ? ' near you' : ''}`}</div>
					<div className="flex items-center gap-8">
						<label className="text-13 font-bold" style={{ color: '#475569' }}>
							Sort:{' '}
							<select aria-label="Sort" data-testid="sort" value={form.sort} onChange={(e) => setForm((f) => ({ ...f, sort: e.target.value }))} className="rounded-full px-10 py-4 font-bold" style={{ background: '#fff', border: '1px solid #e2e8f0', color: '#0f2a4a' }}>
								<option value="">Newest</option>
								<option value="price_asc">Price: low to high</option>
								<option value="price_desc">Price: high to low</option>
							</select>
						</label>
						<AlertButton filters={filters} />
					</div>
				</div>
				<FilterChips form={form} setForm={setForm} />
		</>
	);

	return (
		<EstatesShell left={left} right={right}>
			<DirectorySwitch itemsLabel="Listings" stickyTop={stickyTop} toolbar={toolbarRow} shopsCount={merchantsQ.data?.data?.total} shopsPanel={({ words, setWords }) => <MerchantsPanel words={words} onFind={setWords} nearParams={nm.nearParams} />}>
				{companyMatch && <CompanyEstates shopId={shopId} company={companyName} />}
				{body}
			</DirectorySwitch>
		</EstatesShell>
	);
}

/** Drawing screen 2: browse estates and homes, list beside the map. Replaces the old listings page. */
export default function HomesBrowse() {
	const { data, isLoading, isError } = useGetUserAppSetting();
	const status = data?.data?.payload?.realEstateServiceStatus;
	// while the service settings load, show the real layout with the platform loaders, not the wrapper's plain spinner
	if (isLoading) return <EstatesLoadingShell title="Loading homes" />;
	return <ServiceStatusLandingPage serviceStatus={status} ActiveComponent={ActiveBrowse} isLoading={false} isError={isError} serviceName="Real Estate" />;
}
