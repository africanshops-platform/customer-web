import { useSearchParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import { searchMarketsApi, searchShopsApi } from 'app/configs/data/client/RepositoryClient';
import PillSwitch from './PillSwitch';
import { MarketTile, ShopTile } from './Cards';
import './directory.css';

/**
 * The Items | Shops | Markets switch above a service's list (reg-109). `children` is the list itself; the other two
 * sides search the public directory by name. The side and the typed name are kept in the address (?view=shops&find=mama), so reload and Back return to them.
 */
function DirectorySwitch({ itemsLabel = 'Listings', markets = false, children }) {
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
	const shops = useQuery(['dir-shops', q], () => searchShopsApi({ q, limit: 24 }), { enabled: view === 'shops', keepPreviousData: true });
	const found = useQuery(['dir-market-search', q], () => searchMarketsApi({ q, limit: 24 }), { enabled: view === 'markets', keepPreviousData: true });
	const active = view === 'markets' ? found : shops;
	const list = active.data?.data?.[view === 'markets' ? 'markets' : 'shops'] || [];

	const options = [
		{ key: 'items', label: itemsLabel },
		{ key: 'shops', label: '🏬 Merchants', count: shops.data?.data?.total },
		...(markets ? [{ key: 'markets', label: '🏪 Markets', count: found.data?.data?.total }] : [])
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
			<div className="afd-bar">
				<PillSwitch options={options} value={view} onChange={choose} />
			</div>
			{view === 'items' ? (
				children
			) : (
				<div className="afd-panel">
					<input value={words} onChange={(e) => setWords(e.target.value)} placeholder={`🔎 Find a ${view === 'markets' ? 'market' : 'merchant'} by name`} aria-label="Find by name" />
					{active.isLoading && <div className="afd-empty">Searching…</div>}
					{active.isError && <div className="afd-empty">The search is unavailable just now. Please try again.</div>}
					{active.isSuccess && !list.length && <div className="afd-empty">Nothing found{q ? ` for "${q}"` : ''}.</div>}
					<div className="afd-grid">
						{list.map((item) => (view === 'markets' ? <MarketTile key={item.id} market={item} /> : <ShopTile key={item.id} shop={item} />))}
					</div>
					{active.data?.data?.total > list.length && <p className="afd-more">Showing {list.length} of {active.data.data.total}. Type a name to narrow.</p>}
				</div>
			)}
		</div>
	);
}

export default DirectorySwitch;
