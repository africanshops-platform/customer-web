import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { mySupportTickets } from 'app/configs/data/client/RepositoryAuthClient';
import { getAllProducts } from 'app/configs/data/client/RepositoryClient';
import { STATUS } from '../shared-help/help';

/** A few listings picked at random. Paid advert places replace the random pick later (reg-113). */
export const pick = (list, n, seed) =>
	list
		.map((item, i) => ({ item, at: Math.sin((i + 1) * seed) % 1 }))
		.sort((a, b) => a.at - b.at)
		.slice(0, n)
		.map((x) => x.item);

function Leads() {
	const [seed] = useState(() => 1 + Math.random() * 1000);
	const found = useQuery('activity-leads', () => getAllProducts({ limit: 24 }), { staleTime: 300000, retry: false });
	const products = found?.data?.data?.products;
	const leads = useMemo(() => pick(products || [], 6, seed), [products, seed]);

	return (
		<section className="aac-half aac-leads" aria-label="More marketplace leads">
			<h3>✨ More marketplace leads</h3>
			{found?.isLoading && <p>Finding listings…</p>}
			<div className="aac-grid">
				{leads.map((p) => (
					<Link key={p.id} to={`/marketplace/product/${p.slug}/view`} className="aac-lead">
						<i style={p.imageLinks?.[0]?.url ? { backgroundImage: `url("${p.imageLinks[0].url}")` } : undefined} />
						<span>{p.name}</span>
						<b>₦{Number(p.price || 0).toLocaleString()}</b>
					</Link>
				))}
			</div>
			<Link to="/marketplace/shops" className="aac-more">See the whole market →</Link>
		</section>
	);
}

/** The right side of the activity pages: help requests in the top half, listings in the bottom half. */
function RightRail({ noun, help, report }) {
	const mine = useQuery('help-mine', mySupportTickets);
	const requests = (mine?.data?.data?.items || []).slice(0, 4);

	return (
		<div className="aac-split">
			<section className="aac-half agh-side">
				<h3>🛟 Need help?</h3>
				{report}
				<p>{help ? `Tell us about this ${noun}. Our replies appear below.` : `Press Get help on the ${noun}, or send a general request.`}</p>
				{help || (
					<Link to="/help/new" className="agh-new">Start a request</Link>
				)}
				<h3>My help requests</h3>
				{mine?.isLoading && <p>Loading…</p>}
				{mine?.isError && <p>Your requests could not be loaded just now.</p>}
				{!mine?.isLoading && !mine?.isError && !requests.length && <p>Nothing yet.</p>}
				{requests.map((t) => (
					<Link key={t.id} to={`/help/${t.id}`} className="agh-ticket">
						<b>{t.subject}</b>
						<small>{t.relatedLabel}</small>
						<span className={`agh-pill ${(STATUS[t.status] || STATUS.OPEN).tone}`}>{(STATUS[t.status] || STATUS.OPEN).label}</span>
					</Link>
				))}
			</section>
			<Leads />
		</div>
	);
}

export default RightRail;
