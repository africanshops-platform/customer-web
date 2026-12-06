import { Link } from 'react-router-dom';
import { useListingMerchants } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatesRepo';
import { STAGE_LABEL } from '../estateLabels';

const NAVY = '#0f2a4a';
const SECTIONS = [['photos', 'Photos'], ['facts', 'Key facts'], ['about', 'About'], ['how', 'How buying works']];
const stageColor = { PRESALE: ['#ede9fe', '#5b21b6'], BUILDING: ['#fff7ed', '#c2410c'], READY: ['#dcfce7', '#166534'] };
const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/**
 * The left column of a property page: who is selling this home, the estate it belongs to, and quick jumps to the parts of the page.
 * (The old column was a list of #anchors, which the router turned into a reload to the home page.)
 */
export default function SellerPanel({ listing, company, onChat }) {
	const merchants = useListingMerchants({});
	const homes = merchants.data?.data?.merchants?.find((m) => m.id === listing.shop)?.homes;
	const name = company?.shopname;
	const homesLink = `/realestate/listings?shop=${listing.shop}&company=${encodeURIComponent(name || '')}`;
	const estate = listing.estate;
	const [bg, fg] = stageColor[estate?.stage] || ['#f1f5f9', '#334155'];

	return (
		<div data-testid="home-nav">
			{name && (
				<div className="rounded-2xl overflow-hidden mb-12" style={{ background: '#fff', border: '1px solid #e2e8f0' }} data-testid="seller-card">
					<div style={{ height: 72, background: company.coverimage ? `center/cover url(${company.coverimage})` : 'linear-gradient(135deg,#0f2a4a,#1d4e89)' }} />
					<div className="px-14 pb-14" style={{ marginTop: -22 }}>
						<div className="flex items-center justify-center rounded-full font-extrabold text-20" style={{ width: 44, height: 44, background: '#fb923c', color: '#fff', border: '3px solid #fff' }}>
							{name.charAt(0).toUpperCase()}
						</div>
						<div className="text-12 font-bold mt-8" style={{ color: '#64748b' }}>Sold by</div>
						<div className="text-17 font-extrabold" style={{ color: NAVY }}>{name}</div>
						<div className="flex flex-wrap gap-6 mt-4">
							{company.verified && <span className="text-12 font-extrabold rounded-full px-10 py-2" style={{ background: '#dcfce7', color: '#166534' }}>✔ Verified</span>}
							{homes > 0 && <span className="text-12 font-bold rounded-full px-10 py-2" style={{ background: '#f1f5f9', color: '#334155' }}>{homes} {homes === 1 ? 'home' : 'homes'} listed</span>}
						</div>
						{company.address && <div className="text-13 mt-8" style={{ color: '#64748b' }}>📍 {company.address}</div>}
						<Link to={homesLink} data-testid="company-link" className="block text-center rounded-full py-8 mt-12 text-14 font-extrabold" style={{ background: NAVY, color: '#fff', textDecoration: 'none' }}>
							See all their homes
						</Link>
						<button type="button" onClick={onChat} className="block w-full text-center rounded-full py-8 mt-6 text-14 font-bold" style={{ border: '1px solid #cbd5e1', color: NAVY }}>
							💬 Chat with them
						</button>
					</div>
				</div>
			)}

			{estate && (
				<Link to={`/realestate/estates/${estate.slug}`} data-testid="estate-link" className="block rounded-2xl p-14 mb-12" style={{ background: '#fff', border: '1px solid #e2e8f0', textDecoration: 'none', color: NAVY }}>
					<div className="text-12 font-bold" style={{ color: '#64748b' }}>Part of the estate</div>
					<div className="text-17 font-extrabold">🏘️ {estate.name}</div>
					{estate.stage && <span className="inline-block text-12 font-extrabold rounded-full px-10 py-2 mt-4" style={{ background: bg, color: fg }}>{STAGE_LABEL[estate.stage] || estate.stage}</span>}
					{estate.locationLabel && <div className="text-13 mt-4" style={{ color: '#64748b' }}>📍 {estate.locationLabel}</div>}
					<div className="text-14 font-bold mt-8" style={{ color: '#c2410c' }}>See all homes in this estate →</div>
				</Link>
			)}

			<div className="text-13 font-extrabold mb-6 mt-16" style={{ color: '#64748b' }}>ON THIS PAGE</div>
			<div className="flex flex-wrap gap-6">
				{SECTIONS.map(([id, label]) => (
					<button key={id} type="button" onClick={() => jump(id)} className="rounded-full px-12 py-6 text-13 font-semibold" style={{ background: '#fff', border: '1px solid #e2e8f0', color: NAVY }}>
						{label}
					</button>
				))}
			</div>
		</div>
	);
}
