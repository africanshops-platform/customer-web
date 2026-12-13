import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { styled } from '@mui/material/styles';
import { getAllProducts, getProdCats, searchMarketsApi, searchShopsApi } from 'app/configs/data/client/RepositoryClient';
import PillSwitch from '../../../shared-directory/PillSwitch';
import { ShopTile, Tile } from '../../../shared-directory/Cards';
import LoadMore from '../../../shared-directory/LoadMore';
import { usePagedDirectory } from '../../../shared-directory/paged';
import { idOf, usePlaces } from '../../../shared-directory/places';
import SearchMap from '../../../../vendors-shop/home/search/SearchMap';
import { imageOf } from '../../../../vendors-shop/home/search/searchSections';
import { productQuery, shopPins } from './marketQuery';
import './marketPage.css';

const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
	'& .FusePageSimple-header': {
		backgroundColor: theme.palette.background.paper,
		borderBottomWidth: 1,
		borderStyle: 'solid',
		borderColor: theme.palette.divider
	}
}));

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

/** One market: its shops and its goods, and the way to the next market (State, then local government, then market). */
function MarketPage() {
	const { marketId } = useParams();
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const view = params.get('view') === 'shops' ? 'shops' : 'products';
	const noun = view === 'shops' ? 'merchants' : 'products';
	const q = params.get('q') || '';
	const category = params.get('category') || '';
	const min = params.get('min') || '';
	const max = params.get('max') || '';
	const [limit, setLimit] = useState(24);
	const [state, setState] = useState('');
	const [lga, setLga] = useState('');

	const set = (changes) => {
		const next = new URLSearchParams(params);
		Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
		setParams(next, { replace: true });
		setLimit(24);
	};

	const info = useQuery(['market-info', marketId], () => searchMarketsApi({ market: marketId, limit: 1 }));
	const market = info.data?.data?.markets?.[0];
	useEffect(() => {
		if (market?.stateId) setState(market.stateId);
		if (market?.lgaId) setLga(market.lgaId);
	}, [market?.id, market?.stateId, market?.lgaId]);

	const places = usePlaces(state, lga);
	const shops = usePagedDirectory('market-shops', searchShopsApi, 'shops', { market: marketId, vertical: 'marketplace', q: view === 'shops' ? q : '' });
	const query = productQuery(marketId, { q: view === 'products' ? q : '', category, min, max, limit });
	const products = useQuery(['market-products', query], () => getAllProducts(query), { keepPreviousData: true });
	const categories = useQuery('product-categories', getProdCats, { staleTime: 300000 });
	const categoryList = categories.data?.data?.categories || (Array.isArray(categories.data?.data) ? categories.data.data : []);

	const shopList = shops.items;
	const goods = products.data?.data?.products || [];
	const shopTotal = shops.total;
	const goodsTotal = products.data?.data?.pagination?.total ?? (products.isSuccess ? goods.length : undefined);
	const active = view === 'shops' ? shops : products;

	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const [leftOpen, setLeftOpen] = useState(!isMobile);
	const [rightOpen, setRightOpen] = useState(!isMobile);
	useEffect(() => {
		setLeftOpen(!isMobile);
		setRightOpen(!isMobile);
	}, [isMobile]);

	const header = (
		<div className="afm-head">
			<button type="button" onClick={() => setLeftOpen(!leftOpen)}>☰ Markets</button>
			<PillSwitch
				options={[
					{ key: 'shops', label: '🏬 Merchants', count: shopTotal },
					{ key: 'products', label: '🛍️ Products', count: goodsTotal }
				]}
				value={view}
				onChange={(key) => set({ view: key === 'shops' ? 'shops' : '', q: '' })}
			/>
			<button type="button" onClick={() => setRightOpen(!rightOpen)}>🗺 Map</button>
		</div>
	);

	const sidebar = (
		<div className="afm-side">
			<h3>Find more markets</h3>
			<Select label="Choose a state" value={state} options={places.states} onChange={(v) => { setState(v); setLga(''); }} />
			<Select label="Choose a local government" value={lga} disabled={!state} options={places.lgas} onChange={setLga} />
			{lga && (
				<>
					<h4>Markets in this local government</h4>
					{places.markets.map((m) => (
						<button type="button" key={idOf(m)} className={idOf(m) === marketId ? 'afm-market on' : 'afm-market'} onClick={() => navigate(`/marketplace/market/${idOf(m)}`)}>
							🏪 {m.name}
						</button>
					))}
					{!places.markets.length && <p>No open market here yet.</p>}
				</>
			)}
			{view === 'products' && (
				<>
					<h4>Narrow products</h4>
					<Select label="All categories" value={category} options={categoryList} onChange={(v) => set({ category: v })} />
					<input type="number" min="0" placeholder="Lowest price ₦" aria-label="Lowest price" value={min} onChange={(e) => set({ min: e.target.value })} />
					<input type="number" min="0" placeholder="Highest price ₦" aria-label="Highest price" value={max} onChange={(e) => set({ max: e.target.value })} />
				</>
			)}
		</div>
	);

	const content = (
		<div className="afm">
			<div className="afm-hero">
				<span aria-hidden>🏪</span>
				<div>
					<h1>{market?.name || (info.isLoading ? 'Opening the market…' : 'Market')}</h1>
					<p>{market?.address}</p>
				</div>
			</div>
			{info.isSuccess && !market && <div className="afd-empty">This market is not open on AfricanShops.</div>}
			<input className="afm-search" value={q} onChange={(e) => set({ q: e.target.value })} placeholder={`🔎 Search ${noun} in this market`} aria-label="Search in this market" />
			{view === 'products' && <p className="afm-cart">🛒 One cart holds goods from one market, so everything you pick here can be checked out together.</p>}
			{active.isLoading && <div className="afd-empty">Loading {noun}…</div>}
			{active.isError && !(view === 'shops' ? shopList : goods).length && <div className="afd-empty">The {noun} could not be loaded just now. Please try again.</div>}
			{active.isSuccess && !(view === 'shops' ? shopList : goods).length && <div className="afd-empty">No {noun} found here{q ? ` for "${q}"` : ''}.</div>}
			<div className="afd-grid">
				{view === 'shops'
					? shopList.map((shop) => <ShopTile key={shop.id} shop={shop} />)
					: goods.map((p) => (
							<Tile
								key={idOf(p)}
								to={`/marketplace/product/${p.slug}/view`}
								image={imageOf(p)}
								symbol="🛍️"
								title={p.name}
								sub={p.shortDescription}
								price={p.price ? `₦${Number(p.price).toLocaleString('en-NG')}` : ''}
							/>
						))}
			</div>
			{view === 'shops' && <LoadMore query={shops} />}
			{view === 'products' && goodsTotal > goods.length && (
				<button type="button" className="afm-load" onClick={() => setLimit(limit + 24)}>Show more products</button>
			)}
		</div>
	);

	return (
		<Root
			header={header}
			content={content}
			leftSidebarOpen={leftOpen}
			leftSidebarOnClose={() => setLeftOpen(false)}
			leftSidebarContent={sidebar}
			rightSidebarOpen={rightOpen}
			rightSidebarOnClose={() => setRightOpen(false)}
			rightSidebarContent={<SearchMap pins={shopPins(market, shopList)} point={null} />}
			scroll="content"
		/>
	);
}

export default MarketPage;
