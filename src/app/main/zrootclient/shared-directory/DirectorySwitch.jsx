import { useSearchParams } from 'react-router-dom';
import { searchMarketsApi, searchShopsApi } from 'app/configs/data/client/RepositoryClient';
import PillSwitch from './PillSwitch';
import LoadMore from './LoadMore';
import { usePagedDirectory } from './paged';
import { MarketTile, ShopTile } from './Cards';
import './directory.css';

/**
 * `stickyTop` (a node above the switch) and `toolbar` (a node under it, listings side only) make the whole top area stay put while the list scrolls (desktop).
 * `shopsPanel({ words, setWords })` lets a service draw its own Merchants side (real estate shows only companies with homes); `shopsCount` is its badge.
 * The Items | Shops | Markets switch above a service's list (reg-109). `children` is the list itself; the other two
 * sides search the public directory by name. The side and the typed name are kept in the address (?view=shops&find=mama), so reload and Back return to them.
 */
function DirectorySwitch({ vertical, itemsLabel = 'Listings', markets = false, shopsPanel = null, shopsCount, stickyTop = null, toolbar = null, children }) {
	const [params, setParams] = useSearchParams();
	const view = params.get('view') || 'items';
	const words = params.get('find') || '';
	const setWords = (value) => {
		const next = new URLSearchParams(params);
		if (value) next.set('find', value);
		else next.delete('find');
		setParams(next, { replace: true });
	};
	const q = words.trim();
	const shops = usePagedDirectory('shops', searchShopsApi, 'shops', { q, vertical }, { enabled: view === 'shops' && !shopsPanel });
	const found = usePagedDirectory('markets', searchMarketsApi, 'markets', { q }, { enabled: view === 'markets' });
	const active = view === 'markets' ? found : shops;
	const list = active.items;

	const options = [
		{ key: 'items', label: itemsLabel },
		{ key: 'shops', label: '🏬 Merchants', count: shopsPanel ? shopsCount : shops.total },
		...(markets ? [{ key: 'markets', label: '🏪 Markets', count: found.total }] : [])
	];
	const choose = (key) => {
		const next = new URLSearchParams(params);
		if (key === 'items') next.delete('view');
		else next.set('view', key);
		next.delete('find');
		setParams(next);
	};

	return (
		<div className="afd-root">
			<div className={stickyTop || toolbar ? 'afd-sticky' : undefined} data-testid={stickyTop || toolbar ? 'sticky-top' : undefined}>
				{stickyTop}
				<div className="afd-bar">
					<PillSwitch options={options} value={view} onChange={choose} />
				</div>
				{view === 'items' && toolbar}
			</div>
			{view === 'items' ? (
				children
			) : view === 'shops' && shopsPanel ? (
				shopsPanel({ words, setWords })
			) : (
				<div className="afd-panel">
					<input value={words} onChange={(e) => setWords(e.target.value)} placeholder={`🔎 Find a ${view === 'markets' ? 'market' : 'merchant'} by name`} aria-label="Find by name" />
					{active.isLoading && <div className="afd-empty">Searching…</div>}
					{active.isError && !list.length && <div className="afd-empty">The search is unavailable just now. Please try again.</div>}
					{active.isSuccess && !list.length && <div className="afd-empty">Nothing found{q ? ` for "${q}"` : ''}.</div>}
					<div className="afd-grid">
						{list.map((item) => (view === 'markets' ? <MarketTile key={item.id} market={item} /> : <ShopTile key={item.id} shop={item} />))}
					</div>
					<LoadMore query={active} />
				</div>
			)}
		</div>
	);
}

export default DirectorySwitch;
