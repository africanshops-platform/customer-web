import { Link } from 'react-router-dom';
import { useListingMerchants } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatesRepo';
import { SectionSkeleton } from 'src/app/shared-components/loading';
import EmptyState from 'app/shared-components/empty/EmptyState';

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** One real-estate company: initials, name, where, distance, home count, verified, and a link to its homes. */
function MerchantCard({ merchant: m, n }) {
	return (
		<div className="rounded-2xl bg-white p-16 flex flex-col gap-8" style={{ border: '1px solid #e2e8f0' }} data-testid="merchant-card">
			<div className="flex items-center gap-12">
				<div className="flex items-center justify-center font-extrabold text-18 rounded-xl" style={{ width: 52, height: 52, background: '#0f2a4a', color: '#fff' }}>{initials(m.name)}</div>
				<div className="min-w-0">
					<div className="text-17 font-extrabold truncate"><span className="mr-6" style={{ color: '#64748b' }}>{n}</span>{m.name}</div>
					<div className="text-13 truncate" style={{ color: '#64748b' }}>📍 {m.address || 'Address on request'}{m.distanceKm != null ? ` · ${m.distanceKm} km` : ''}</div>
				</div>
			</div>
			<div className="text-14 font-bold" style={{ color: '#475569' }}>
				{m.homes} {m.homes === 1 ? 'home' : 'homes'} listed{m.verified ? <span style={{ color: '#15803d' }}> · ✔ Verified</span> : null}
			</div>
			<Link to={`/realestate/listings?shop=${m.id}&company=${encodeURIComponent(m.name)}`} className="self-start rounded-full px-16 py-6 font-bold text-14" style={{ background: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', textDecoration: 'none' }}>
				See their homes
			</Link>
		</div>
	);
}

/** Drawing screen 3: the companies behind the homes, nearest first when near-me is on, most homes first otherwise. */
export default function MerchantsPanel({ words, nearParams, onFind }) {
	const q = (words || '').trim();
	const { data, isLoading, isError } = useListingMerchants({ ...(nearParams || {}), ...(q ? { q } : {}) });
	const merchants = data?.data?.merchants || [];
	return (
		<div data-testid="merchants-panel">
			<input value={words || ''} onChange={(e) => onFind(e.target.value)} placeholder="🔎 Find a merchant by name" aria-label="Find a merchant by name" className="w-full rounded-full px-16 py-10 mb-12" style={{ background: '#fff', border: '1px solid #e2e8f0' }} />
			{isLoading ? (
				<SectionSkeleton variant="cards" />
			) : isError ? (
				<EmptyState compact variant="missing" title="Merchants are unavailable just now" text="Please try again in a moment." />
			) : merchants.length === 0 ? (
				<EmptyState compact variant="search" title={nearParams ? 'No merchants near you' : 'No merchants found'} text={nearParams ? 'Try a wider distance.' : q ? `Nothing matches "${q}".` : 'Companies appear here once they list a home.'} />
			) : (
				<>
					<div className="text-20 font-extrabold mb-12" data-testid="merchants-count">{merchants.length} real estate {merchants.length === 1 ? 'merchant' : 'merchants'}{nearParams ? ' near you' : ''}</div>
					<div className="grid gap-12 grid-cols-1 md:grid-cols-2">
						{merchants.map((m, i) => <MerchantCard key={m.id} merchant={m} n={i + 1} />)}
					</div>
				</>
			)}
		</div>
	);
}
