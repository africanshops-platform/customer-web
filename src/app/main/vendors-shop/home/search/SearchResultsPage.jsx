import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueries, useQuery } from 'react-query';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { styled } from '@mui/material/styles';
import {
	getBOperationalCountries,
	getLgasByStateId,
	getMarketsByLgaId,
	getStateByCountryId
} from 'app/configs/data/client/RepositoryClient';
import { RADIUS_OPTIONS_KM, searchPlaces } from 'src/app/main/zrootclient/shared-near/nearby';
import { imageOf, pinsOf, queryFor, readSearch, SECTIONS, seeAll } from './searchSections';
import useBrowseArea from 'src/app/main/zrootclient/buz-marketplace/shops/browse/useBrowseArea';
import BrowseBanner from 'src/app/main/zrootclient/buz-marketplace/shops/browse/BrowseBanner';
import SearchMap from './SearchMap';
import LoadMore from '../../../zrootclient/shared-directory/LoadMore';
import '../../../zrootclient/shared-directory/directory.css';
import { usePagedDirectory } from '../../../zrootclient/shared-directory/paged';
import './SearchResultsPage.css';

/** Same three areas as the service pages: filters left, results in the centre, map right. */
const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
	'& .FusePageSimple-header': {
		backgroundColor: theme.palette.background.paper,
		borderBottomWidth: 1,
		borderStyle: 'solid',
		borderColor: theme.palette.divider
	}
}));

const listIn = (data, key) => data?.data?.[key] || [];
const idOf = (x) => x.id || x._id;

function Select({ label, value, options, onChange, disabled }) {
	return (
		<select aria-label={label} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
			<option value="">{label}</option>
			{options.map((o) => (
				<option key={idOf(o)} value={idOf(o)}>{o.name}</option>
			))}
		</select>
	);
}

function MarketFilter({ s, set }) {
	const countries = useQuery('search-countries', getBOperationalCountries, { staleTime: 300000 });
	const all = countries.data?.data?.countries || countries.data?.data?.data || [];
	const country = all.find((c) => c.name === 'Nigeria') || all[0];
	const states = useQuery(['search-states', country && idOf(country)], () => getStateByCountryId(idOf(country)), { enabled: Boolean(country) });
	const lgas = useQuery(['search-lgas', s.state], () => getLgasByStateId(s.state), { enabled: Boolean(s.state) });
	const markets = useQuery(['search-markets', s.lga], () => getMarketsByLgaId(s.lga), { enabled: Boolean(s.lga) });
	return (
		<div className="afs-market">
			<Select label="All states" value={s.state} options={listIn(states.data, 'states')} onChange={(v) => set({ state: v, lga: '', market: '' })} />
			<Select label="All local governments" value={s.lga} disabled={!s.state} options={listIn(lgas.data, 'lgas')} onChange={(v) => set({ lga: v, market: '' })} />
			<Select label="All markets" value={s.market} disabled={!s.lga} options={listIn(markets.data, 'markets')} onChange={(v) => set({ market: v })} />
		</div>
	);
}

function Card({ item, section }) {
	const card = section.card(item);
	const image = imageOf(item);
	return (
		<Link className="afs-card" to={card.to}>
			<div className="afs-ph" style={image ? { backgroundImage: `url("${image}")` } : undefined}>{image ? '' : section.icon}</div>
			<div className="afs-b">
				<h4>{card.title}</h4>
				<p>{card.sub}</p>
				<b>{card.price}</b>
				{card.badge && <u>{card.badge}</u>}
				{item.distanceKm != null && <small>{item.distanceKm} km</small>}
				{section.key === 'markets' && <small className="go">Enter market →</small>}
			</div>
		</Link>
	);
}

function SearchResultsPage() {
	const [params, setParams] = useSearchParams();
	const browse = useBrowseArea();
	const s = { ...readSearch(params), browse: browse.filter };
	const [words, setWords] = useState(s.q);
	const [where, setWhere] = useState(s.place);
	const [note, setNote] = useState('');
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const [leftOpen, setLeftOpen] = useState(!isMobile);
	const [rightOpen, setRightOpen] = useState(!isMobile);
	useEffect(() => {
		setLeftOpen(!isMobile);
		setRightOpen(!isMobile);
	}, [isMobile]);

	useEffect(() => {
		setWords(s.q);
		setWhere(s.place);
	}, [s.q, s.place]);

	const set = (changes) => {
		const next = new URLSearchParams(params);
		Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
		setParams(next);
	};

	const submit = async (e) => {
		e.preventDefault();
		setNote('');
		const changes = { q: words.trim() };
		if (!where.trim()) {
			Object.assign(changes, { lat: '', lng: '', place: '' });
		} else if (where !== s.place) {
			const [found] = await searchPlaces(where).catch(() => []);
			if (!found) {
				setNote(`We could not find "${where.trim()}". Try a town or area.`);
				return;
			}
			Object.assign(changes, { lat: String(found.lat), lng: String(found.lng), place: found.label });
		}
		set(changes);
	};

	const results = useQueries(
		SECTIONS.map((section) => {
			const query = queryFor(section, s);
			return { queryKey: ['search', section.key, query], queryFn: () => section.fetch(query), retry: 1, staleTime: 30000 };
		})
	);
	// The Merchants and Markets tabs scroll through every match; the All tab keeps its short preview.
	const open = SECTIONS.find((x) => x.directory && x.key === s.tab);
	const { limit, ...openQuery } = open ? queryFor(open, s) : {};
	const paged = usePagedDirectory(`search-${open?.key}`, open?.fetch, open?.list, openQuery, { enabled: Boolean(open), keepPreviousData: false });
	const rows = SECTIONS.map((section, i) => {
		if (section === open) {
			return { section, items: paged.items, count: paged.total ?? 0, loading: paged.isLoading, failed: paged.isError && !paged.items.length };
		}
		const items = listIn(results[i].data, section.list);
		return {
			section,
			items,
			count: results[i].data?.data?.pagination?.total ?? items.length,
			loading: results[i].isLoading,
			failed: results[i].isError
		};
	});
	const busy = rows.some((r) => r.loading);
	const total = rows.reduce((n, r) => n + r.count, 0);
	const chosenMarket = listIn(results[SECTIONS.findIndex((x) => x.key === 'markets')].data, 'markets').find((m) => m.id === s.market);
	const shown = rows.filter((r) => s.tab === 'all' || r.section.key === s.tab);
	const wider = RADIUS_OPTIONS_KM.find((km) => km > s.radius);

	const header = (
		<div className="afs-head">
			<button type="button" className="afs-toggle" onClick={() => setLeftOpen(!leftOpen)}>☰ Filters</button>
			<div className="afs-tabs">
				<button type="button" className={s.tab === 'all' ? 'on' : ''} onClick={() => set({ tab: '' })}>All <em>{busy ? '…' : total}</em></button>
				{rows.map((r) => (
					<button type="button" key={r.section.key} className={s.tab === r.section.key ? 'on' : ''} onClick={() => set({ tab: r.section.key })}>
						{r.section.icon} {r.section.name} <em>{r.loading ? '…' : r.count}</em>
					</button>
				))}
			</div>
			<button type="button" className="afs-toggle" onClick={() => setRightOpen(!rightOpen)}>🗺 Map</button>
		</div>
	);

	const filters = (
		<div className="afs-side">
			<h3>Search</h3>
			<form onSubmit={submit}>
				<input value={words} onChange={(e) => setWords(e.target.value)} placeholder="What are you looking for?" aria-label="Search words" />
				<input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="📍 Town or area" aria-label="Search place" />
				<button type="submit" className="afs-go">Search</button>
			</form>
			{note && <p role="alert" className="afs-note">{note}</p>}
			{s.point && (
				<>
					<h4>Within</h4>
					<div className="afs-chips">
						{RADIUS_OPTIONS_KM.map((km) => (
							<button type="button" key={km} className={km === s.radius ? 'on' : ''} onClick={() => set({ radius: String(km) })}>{km} km</button>
						))}
						<button type="button" onClick={() => set({ lat: '', lng: '', place: '' })}>Anywhere</button>
					</div>
				</>
			)}
			<h4>Marketplace and markets</h4>
			<MarketFilter s={s} set={set} />
		</div>
	);

	const content = (
		<div className="afs">
				<p>
					{busy ? 'Searching' : `${total} results`}
					{s.q && <> for <b>"{s.q}"</b></>}
					{s.point && <> near <b>{s.place}</b></>}
				</p>
				<BrowseBanner browse={browse} />
				{shown.map(({ section, items, count, loading, failed }) => (
					<section key={section.key}>
						<header>
							<h3>{section.icon} {section.key === 'shops' && s.market ? `Merchants in ${chosenMarket?.name || 'the chosen market'}` : section.name} {!loading && <em>{count}</em>}</h3>
							<span>{section.key === 'shops' && s.market ? 'All merchants in this market' : section.near ? (s.point ? `Nearest first, within ${s.radius} km` : 'Anywhere') : 'By state and market, not distance'}</span>
							{section.all && <Link to={seeAll(section, s)}>See all in {section.name} →</Link>}
							{section.key === 'shops' && s.market && (
								<button type="button" className="afs-clear" onClick={() => set({ market: '' })}>Clear market ✕</button>
							)}
						</header>
												{loading && <div className="afs-empty">Searching {section.name}…</div>}
						{failed && <div className="afs-empty">{section.name} could not be searched just now. Please try again.</div>}
						{!loading && !failed && !items.length && (
							<div className="afs-empty">
								Nothing found{s.q ? ` for "${s.q}"` : ''}.
								{section.near && s.point && wider && <button type="button" onClick={() => set({ radius: String(wider) })}>Widen to {wider} km</button>}
							</div>
						)}
						<div className="afs-grid">
							{items.map((item) => (
								<Card key={idOf(item)} item={item} section={section} />
							))}
						</div>
						{section === open && <LoadMore query={paged} />}
					</section>
				))}
				{s.tab === 'all' && (
					<div className="afs-empty">
						🔧 <b>Engineering:</b> repair shops are searched by type of work. <Link to="/engineering/find-shops">Find repair shops →</Link>
					</div>
				)}
		</div>
	);

	return (
		<Root
			header={header}
			content={content}
			leftSidebarOpen={leftOpen}
			leftSidebarOnClose={() => setLeftOpen(false)}
			leftSidebarContent={filters}
			rightSidebarOpen={rightOpen}
			rightSidebarOnClose={() => setRightOpen(false)}
			rightSidebarContent={<SearchMap pins={pinsOf(shown)} point={s.point} radiusKm={s.radius} />}
			scroll="content"
		/>
	);
}

export default SearchResultsPage;
