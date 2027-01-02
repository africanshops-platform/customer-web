import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import InfiniteList from 'app/shared-components/infinite/InfiniteList';
import { useAgroProducers, useAgroRegions } from 'app/configs/data/server-calls/agro/useAgroMapRepo';
import PillSwitch from '../shared-directory/PillSwitch';
import useUserLocation from '../shared-near/useUserLocation';
import AgroMap from './AgroMap';
import { barsOf, cropGroups, distanceText, emojiOf, MAP, monthChoices, nextSearch, RADII, readChoice, regionOf, toQuery } from './agroModel';
import { Brand, CardSkeleton, ProducerCard, useFollowing } from './AgroParts';

const KINDS = [{ key: '', label: 'All' }, { key: 'FARM', label: 'Farms' }, { key: 'MINE', label: 'Mines' }];

const WORDS = { ALL: ['farm or mine', 'farms and mines'], FARM: ['farm', 'farms'], MINE: ['mine', 'mines'] };

function Chip({ on, children, ...rest }) {
	return <button type="button" className={`agt-chip${on ? ' on' : ''}`} aria-pressed={Boolean(on)} {...rest}>{children}</button>;
}

/** Africa › Nigeria › Kaduna, and what lies under the last one. */
function Places({ data, choice, go, selectedId, onSelect }) {
	const [text, setText] = useState('');
	const level = data?.level ?? 'country';
	const all = data?.regions ?? [];
	const shown = all.filter((r) => r.name.toLowerCase().includes(text.trim().toLowerCase()));
	useEffect(() => setText(''), [choice.country, choice.state]);
	const open = (r) => {
		if (choice.km) onSelect(r.id);
		else if (level === 'country') go({ country: r.id });
		else if (level === 'state') go({ country: r.country, state: r.id });
		else go({ lga: choice.lga === r.id ? undefined : r.id });
	};
	const word = level === 'country' ? 'Country' : (data?.label ?? 'Region');
	const find = word === 'LGA' ? 'Find an LGA' : `Find a ${word.toLowerCase()}`;

	return (
		<section>
			<h2>Place</h2>
			<nav className="agt-trail" aria-label="Place">
				<button type="button" onClick={() => go({ country: undefined })} aria-current={!choice.country && !choice.km ? 'true' : undefined}>Africa</button>
				{(data?.trail ?? []).map((t, i, list) => (
					<button key={t.id} type="button" aria-current={i === list.length - 1 ? 'true' : undefined} onClick={() => go(i === 0 ? { country: t.id } : { state: t.id })}>{t.name}</button>
				))}
			</nav>
			<input className="agt-find" value={text} onChange={(e) => setText(e.target.value)} placeholder={find} aria-label={find} />
			<ul className="agt-places">
				{shown.map((r) => (
					<li key={r.id ?? 'none'}>
						<button type="button" disabled={!r.id} className={(choice.lga ?? selectedId) === r.id ? 'on' : ''} onClick={() => open(r)}>
							<span>{r.name}</span>
							<em className={r.producers ? '' : 'z'}>{r.producers || '–'}</em>
						</button>
					</li>
				))}
				{data && !shown.length && <li className="agt-none">No {word === 'LGA' ? word : word.toLowerCase()} by that name.</li>}
			</ul>
		</section>
	);
}

function Filters({ data, choice, go, ...rest }) {
	return (
		<aside className="agt-left">
			<section>
				<h2>Show</h2>
				<PillSwitch options={KINDS} value={choice.kind ?? ''} onChange={(kind) => go({ kind: kind || undefined })} />
			</section>
			<Places data={data} choice={choice} go={go} {...rest} />
			{cropGroups(data?.crops).map((g) => (
				<section key={g.key}>
					<h2>{g.label}</h2>
					<div className="agt-chips">
						{g.crops.map((c) => (
							<Chip key={c.slug} on={choice.crop === c.slug} onClick={() => go({ crop: choice.crop === c.slug ? undefined : c.slug })}>{emojiOf(c)} {c.name}</Chip>
						))}
					</div>
				</section>
			))}
			<section>
				<h2>Ready by</h2>
				<div className="agt-chips">
					<Chip on={!choice.month} onClick={() => go({ month: undefined })}>Any month</Chip>
					{monthChoices().map((m) => <Chip key={m.value} on={choice.month === m.value} onClick={() => go({ month: m.value })}>{m.label}</Chip>)}
				</div>
			</section>
		</aside>
	);
}

/** One box for produce and places. */
function Search({ data, go }) {
	const [text, setText] = useState('');
	const q = text.trim().toLowerCase();
	const crops = q ? (data?.crops ?? []).filter((c) => c.name.toLowerCase().includes(q)).slice(0, 5) : [];
	const places = q && data?.level !== 'lga' ? (data?.regions ?? []).filter((r) => r.id && r.name.toLowerCase().includes(q)).slice(0, 6) : [];
	const pick = (change) => { setText(''); go(change); };

	return (
		<div className="agt-search">
			<input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search a crop, mineral or place" aria-label="Search a crop, mineral or place" />
			{q && (
				<ul>
					{crops.map((c) => <li key={c.slug}><button type="button" onClick={() => pick({ crop: c.slug })}>{emojiOf(c)} {c.name}</button></li>)}
					{places.map((r) => <li key={r.id}><button type="button" onClick={() => pick(data.level === 'country' ? { country: r.id } : { country: r.country, state: r.id, km: undefined })}>📍 {r.name}</button></li>)}
					{!crops.length && !places.length && <li className="agt-none">Nothing by that name here.</li>}
				</ul>
			)}
		</div>
	);
}

function RegionCard({ region, data, choice, go }) {
	if (!region) return null;
	const { level } = data;
	const bars = barsOf(region);
	const far = distanceText(region.distanceKm);
	const under = level === 'country' ? { country: region.id } : { country: region.country, state: region.id, km: undefined };
	const isLga = level === 'lga';
	const from = level === 'country' ? 'Africa' : 'Around you';
	const people = `${region.producers} ${region.producers === 1 ? 'producer' : 'producers'}`;

	return (
		<section className="agt-region" aria-live="polite">
			<div>
				<small>{[data.trail.at(-1)?.name ?? from, far].filter(Boolean).join(' · ')}</small>
				<h2>{region.name}</h2>
				<small>{region.producers ? `${people} listed` : 'No one listed here yet'}</small>
			</div>
			<div className="agt-bars">
				{bars.map((b) => (
					<div key={b.slug}>
						<b>{emojiOf(b)} {b.name}</b>
						<u><i style={{ width: `${b.share}%` }} /></u>
						<span>{b.say}</span>
					</div>
				))}
				{!bars.length && <p>Know a farmer here? They can list their farm free on AfricanShops.</p>}
			</div>
			<div className="agt-acts">
				{isLga ? (
					<button type="button" className="agt-go" disabled={!region.producers} onClick={() => go({ lga: choice.lga === region.id ? undefined : region.id })}>{choice.lga === region.id ? 'Show all around' : `See ${people}`}</button>
				) : (
					<button type="button" className="agt-go" onClick={() => go(under)}>Open {region.name}</button>
				)}
				<button type="button" className="agt-go line" disabled title="The price board is being built">Guide price: coming</button>
			</div>
		</section>
	);
}

export default function AgroMapPage() {
	const navigate = useNavigate();
	const [search, setSearch] = useSearchParams();
	const choice = useMemo(() => readChoice(search), [search]);
	const gps = useUserLocation(Boolean(choice.km));
	const point = gps.position;
	const locating = Boolean(choice.km) && !point && ['idle', 'locating'].includes(gps.status);
	const query = useMemo(() => toQuery(choice, point), [choice, point]);
	const map = useAgroRegions(query);
	const list = useAgroProducers(query);
	const following = useFollowing();
	const [tab, setTab] = useState('around');
	const [picked, setPicked] = useState(null);
	const box = useRef(null);
	const quiet = useRef(0);

	const go = (change) => { setPicked(null); setTab('around'); setSearch(nextSearch(choice, change)); };
	const { data } = map;
	const regions = data?.regions ?? [];
	const level = data?.level ?? 'country';
	const items = useMemo(() => (list.data?.pages ?? []).flatMap((p) => p?.items ?? []), [list.data]);
	const total = list.data?.pages?.[0]?.total ?? 0;
	const selectedId = (regions.some((r) => r.id === picked) && picked) || choice.lga || regions.find((r) => r.producers)?.id || regions[0]?.id;
	const region = regions.find((r) => r.id === selectedId);
	const here = choice.km && point ? 'around you' : `in ${choice.lga ? region?.name : (data?.trail.at(-1)?.name ?? 'Africa')}`;
	const [one, many] = WORDS[choice.kind] ?? WORDS.ALL;
	const nobody = following.query.isError ? 'Your list could not be loaded' : 'You follow no one yet';
	const emptyTitle = following.signedIn ? nobody : 'Sign in to follow a farm';
	const cards = tab === 'following' ? following.items : items;

	// A pin moves the list to its first card.
	function select(id) {
		setPicked(id);
		const first = items.find((p) => regionOf(level, p, regions)?.id === id);
		const card = first && box.current?.querySelector(`[data-producer="${first.id}"]`);
		if (!card) return;
		quiet.current = Date.now() + 900;
		box.current.scrollTo({ top: card.offsetTop - 12, behavior: 'smooth' });
	}

	// Scrolling the list travels the map.
	function onScroll() {
		if (Date.now() < quiet.current || tab !== 'around') return;
		const top = box.current.scrollTop + 70;
		const card = [...box.current.querySelectorAll('[data-producer]')].find((c) => c.offsetTop + c.offsetHeight > top);
		const r = card && regionOf(level, items.find((p) => p.id === card.dataset.producer) ?? {}, regions);
		if (r && r.id !== selectedId) setPicked(r.id);
	}

	useEffect(() => { box.current?.scrollTo?.({ top: 0 }); }, [search, tab]);

	return (
		<div className="agt">
			<Brand />
			<div className="agt-three">
				<Filters data={data} choice={choice} go={go} selectedId={selectedId} onSelect={select} />
				<main className="agt-map">
					<AgroMap
						regions={regions}
						ready={Boolean(data) && !map.isPreviousData}
						frame={choice.km && point ? `km${choice.km}` : (choice.state ?? choice.country ?? 'africa')}
						selectedId={selectedId}
						onSelect={select}
						point={point}
						radiusKm={choice.km && point ? Number(choice.km) : null}
						exact={choice.country ? items.filter((p) => p.exact) : []}
						onOpen={(id) => navigate(`${MAP}/${id}`)}
					/>
					<div className="agt-top">
						<Search data={data} go={go} />
						<div className="agt-chips">
							{RADII.map((km) => <Chip key={km} on={Number(choice.km) === km} onClick={() => go({ km: Number(choice.km) === km ? undefined : String(km) })}>{km === RADII[0] ? '📍 ' : ''}{km.toLocaleString('en-NG')} km</Chip>)}
							<Chip on={!choice.km && !choice.country} onClick={() => go({ country: undefined })}>All Africa</Chip>
						</div>
						{locating && <p className="agt-say">Finding where you are…</p>}
						{choice.km && !point && !locating && <p className="agt-say">We could not get your location, so this is all of Africa. Allow location in your browser, or choose a country. <button type="button" onClick={gps.refresh}>Try again</button></p>}
						{map.isError && <p className="agt-say">The map could not be loaded. <button type="button" onClick={() => map.refetch()}>Try again</button></p>}
					</div>
					<RegionCard region={region} data={data} choice={choice} go={go} />
				</main>
				<section className="agt-right">
					<div className="agt-rh">
						<PillSwitch options={[{ key: 'around', label: 'On the map', count: list.data ? total : undefined }, { key: 'following', label: 'Following', count: following.signedIn && following.query.data ? following.items.length : undefined }]} value={tab} onChange={setTab} />
						{tab === 'around' && <h1>{list.data ? `${total} ${total === 1 ? one : many} ${here}` : 'Looking…'}</h1>}
						{tab === 'around' && <small>{choice.km && point ? 'Nearest to you first. ' : ''}Scroll to travel the map.</small>}
						{tab === 'following' && <h1>Farms and mines you follow</h1>}
					</div>
					<div className="agt-list" ref={box} onScroll={onScroll}>
						{tab === 'around' && list.isLoading && [1, 2, 3].map((n) => <CardSkeleton key={n} />)}
						{tab === 'around' && list.isError && <p className="agt-empty">The list could not be loaded. <button type="button" onClick={() => list.refetch()}>Try again</button></p>}
						{cards.map((p) => <ProducerCard key={p.id} producer={p} on={tab === 'around' && regionOf(level, p, regions)?.id === selectedId} />)}
						{tab === 'around' && list.data && items.length > 0 && <InfiniteList hasNextPage={list.hasNextPage} isFetchingNextPage={list.isFetchingNextPage} fetchNextPage={list.fetchNextPage} shown={items.length} total={total} restoreKey={`agro:${search}`} />}
						{tab === 'around' && list.data && !items.length && (
							<div className="agt-empty">
								<i aria-hidden>🌍</i>
								<b>Nobody listed {here} for that choice yet</b>
								<p>Look further, or take away a filter.</p>
								<button type="button" className="agt-go" onClick={() => setSearch({})}>Look across Africa</button>
							</div>
						)}
						{tab === 'following' && !following.items.length && (
							<div className="agt-empty">
								<i aria-hidden>🌱</i>
								<b>{emptyTitle}</b>
								<p>{following.query.isError ? 'Please try again in a moment.' : 'Press Follow on a farm or a mine to keep it here. Only you can see who you follow.'}</p>
								{!following.signedIn && <button type="button" className="agt-go" onClick={() => navigate('/sign-in')}>Sign in</button>}
							</div>
						)}
					</div>
				</section>
			</div>
		</div>
	);
}
