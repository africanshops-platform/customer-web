import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAcceptCounterOffer, useGetMyOffers, useUpdateOfferBid, useWithdrawOffer } from 'app/configs/data/server-calls/auth/userapp/a_estates/useOffersRepo';
import PageSkeleton from 'app/shared-components/loading/PageSkeleton';
import EstatesShell from '../EstatesShell';
import EstatesMap from '../EstatesMap';
import { naira } from '../estateLabels';
import { ActionButton, fieldStyle } from '../home/SidePanel';
import ClienttErrorPage from '../../../components/ClienttErrorPage';
import JourneyNav from './JourneyNav';

const STEPS = ['Sent', 'Seller reply', 'Accepted', 'Purchase'];
/** Where an offer stands on the four steps, and which filter it belongs to (drawing 10: Needs me, Waiting, Done). */
const STAND = {
	PENDING: { step: 0, group: 'waiting', label: 'Sent, waiting for the seller' },
	COUNTERED: { step: 1, group: 'needs', label: 'The seller countered' },
	ACCEPTED: { step: 2, group: 'needs', label: 'Accepted' },
	REJECTED: { step: 1, group: 'done', label: 'Declined by the seller' },
	WITHDRAWN: { step: 0, group: 'done', label: 'Withdrawn' },
	EXPIRED: { step: 0, group: 'done', label: 'Expired' }
};
const FILTERS = [['all', 'All'], ['needs', 'Needs me'], ['waiting', 'Waiting'], ['done', 'Done']];
const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16, marginBottom: 12 };

function Steps({ step, dead }) {
	return (
		<div className="flex items-center gap-8 mt-12" data-testid="offer-steps">
			{STEPS.map((s, i) => (
				<div key={s} className="flex items-center gap-8">
					<span
						className="text-12 font-bold rounded-full px-10 py-4"
						style={{ background: !dead && i <= step ? '#0f2a4a' : '#e2e8f0', color: !dead && i <= step ? '#fff' : '#64748b' }}
					>
						{s}
					</span>
					{i < STEPS.length - 1 && <span style={{ color: '#cbd5e1' }}>›</span>}
				</div>
			))}
		</div>
	);
}

/** "The seller replied": a counter offer can be answered right here, without opening anything. */
function CounterBanner({ offer }) {
	const accept = useAcceptCounterOffer();
	const counter = useUpdateOfferBid();
	const decline = useWithdrawOffer();
	const [mode, setMode] = useState(null);
	const [amount, setAmount] = useState('');
	const busy = accept.isLoading || counter.isLoading || decline.isLoading;
	const value = Number(String(amount).replace(/[^\d]/g, ''));

	return (
		<div style={{ ...card, background: 'linear-gradient(135deg,#fff7ed,#ffedd5)', borderColor: '#fdba74' }} data-testid="counter-banner">
			<div className="text-13 font-bold" style={{ color: '#c2410c' }}>
				The seller replied
			</div>
			<div className="text-28 font-extrabold" style={{ color: '#0f2a4a' }}>
				Counter offer: {naira(offer.counterOfferAmount)}
			</div>
			<div className="text-14" style={{ color: '#64748b' }}>
				Your offer {naira(offer.offerAmount)} · listed {naira(offer.originalPrice)} · {offer.property?.title}
			</div>
			{offer.counterOfferMessage && (
				<div className="text-14 mt-8" style={{ color: '#334155' }}>
					“{offer.counterOfferMessage}”
				</div>
			)}
			<div className="flex flex-wrap items-center gap-8 mt-12">
				<div style={{ width: 140 }}>
					<ActionButton compact pending={accept.isLoading} pendingLabel="Accepting" disabled={busy} onClick={() => accept.mutate(offer.id)}>
						Accept
					</ActionButton>
				</div>
				<button type="button" disabled={busy} onClick={() => setMode(mode === 'counter' ? null : 'counter')} className="rounded-full px-16 py-8 text-14 font-bold" style={{ border: '1px solid #0f2a4a', color: '#0f2a4a' }}>
					Counter
				</button>
				<button type="button" disabled={busy} onClick={() => decline.mutate(offer.id)} className="rounded-full px-16 py-8 text-14 font-bold" style={{ border: '1px solid #cbd5e1', color: '#64748b' }}>
					{decline.isLoading ? 'Declining' : 'Decline'}
				</button>
			</div>
			{mode === 'counter' && (
				<div className="flex items-center gap-8 mt-12" data-testid="counter-form">
					<input aria-label="Your new offer" placeholder="Your new offer in naira" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ ...fieldStyle, marginTop: 0 }} />
					<div style={{ width: 140 }}>
						<ActionButton
							compact
							pending={counter.isLoading}
							disabled={!value}
							onClick={() => counter.mutate({ offerId: offer.id, formData: { offerAmount: value } }, { onSuccess: () => setMode(null) })}
						>
							Send
						</ActionButton>
					</div>
				</div>
			)}
		</div>
	);
}

function OfferCard({ offer, n }) {
	const stand = STAND[offer.status] || STAND.PENDING;
	const withdraw = useWithdrawOffer();
	const image = offer.property?.listingImages?.[0]?.url;
	const agreed = offer.status === 'ACCEPTED';

	return (
		<div style={card} data-testid="offer-card">
			<div className="flex gap-12">
				<div className="flex items-center justify-center rounded-full text-13 font-bold" style={{ width: 28, height: 28, background: '#0f2a4a', color: '#fff', flex: 'none' }}>
					{n}
				</div>
				{image && <img src={image} alt="" style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 12, flex: 'none' }} />}
				<div className="flex-1 min-w-0">
					<div className="text-16 font-extrabold" style={{ color: '#0f2a4a' }}>
						{offer.property?.title}
					</div>
					<div className="text-14" style={{ color: '#64748b' }}>
						{agreed ? `Agreed at ${naira(offer.offerAmount)}` : `Offer ${naira(offer.offerAmount)} · listed ${naira(offer.originalPrice)}`} · {stand.label}
					</div>
				</div>
			</div>
			<Steps step={stand.step} dead={stand.group === 'done'} />
			<div className="flex flex-wrap gap-8 mt-12">
				{agreed && (
					<Link to={`/realestate/property-acquisition/${offer.id}`} className="rounded-full px-16 py-8 text-14 font-bold" style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', color: '#fff', textDecoration: 'none' }}>
						Continue purchase
					</Link>
				)}
				{offer.property?.slug && (
					<Link to={`/realestate/listings/${offer.property.slug}/view`} className="rounded-full px-16 py-8 text-14 font-bold" style={{ border: '1px solid #cbd5e1', color: '#0f2a4a', textDecoration: 'none' }}>
						View home
					</Link>
				)}
				{offer.status === 'PENDING' && (
					<button type="button" disabled={withdraw.isLoading} onClick={() => withdraw.mutate(offer.id)} className="rounded-full px-16 py-8 text-14 font-bold" style={{ border: '1px solid #cbd5e1', color: '#64748b' }}>
						{withdraw.isLoading ? 'Withdrawing' : 'Withdraw'}
					</button>
				)}
			</div>
		</div>
	);
}

/** Drawing screen 10: every offer with its next step, and a counter offer that cannot be missed and is answered in place. */
export default function MyOffers() {
	const { data, isLoading, isError, refetch } = useGetMyOffers(1, 50);
	const [filter, setFilter] = useState('all');
	const offers = useMemo(() => data?.data?.offers || [], [data]);
	const shown = offers.filter((o) => filter === 'all' || (STAND[o.status] || STAND.PENDING).group === filter);
	const countered = offers.filter((o) => o.status === 'COUNTERED');
	const items = shown.map((o) => ({ id: o.id, lat: Number(o.property?.latitude), lng: Number(o.property?.longitude), name: o.property?.title }));

	let body;
	if (isLoading) body = <PageSkeleton title="Loading your offers" body="list" />;
	else if (isError) body = <ClienttErrorPage message="We could not load your offers." onRetry={refetch} onBack={() => window.history.back()} />;
	else
		body = (
			<div data-testid="my-offers">
				<div className="text-24 font-extrabold">My offers</div>
				<div className="text-14 mb-12" style={{ color: '#64748b' }}>
					A counter offer is answered right here. An accepted offer takes you straight to the purchase.
				</div>
				{countered.map((o) => (
					<CounterBanner key={o.id} offer={o} />
				))}
				<div className="flex flex-wrap gap-8 mb-12">
					{FILTERS.map(([key, label]) => (
						<button
							key={key}
							type="button"
							onClick={() => setFilter(key)}
							className="rounded-full px-14 py-6 text-13 font-bold"
							style={{ background: filter === key ? '#0f2a4a' : '#fff', color: filter === key ? '#fff' : '#0f2a4a', border: '1px solid #cbd5e1' }}
						>
							{label}
						</button>
					))}
				</div>
				{shown.length === 0 && <div className="text-15" style={{ color: '#64748b' }}>No offers here yet.</div>}
				{shown.map((o, i) => (
					<OfferCard key={o.id} offer={o} n={i + 1} />
				))}
			</div>
		);

	return <EstatesShell left={<JourneyNav active="Offers" />} right={<EstatesMap items={items} />}>{body}</EstatesShell>;
}
