import EmptyState from 'app/shared-components/empty/EmptyState';
import { Link } from 'react-router-dom';
import { useMyAcquisitions } from 'app/configs/data/server-calls/auth/userapp/a_estates/useShortlistRepo';
import PageSkeleton from 'app/shared-components/loading/PageSkeleton';
import EstatesShell from '../EstatesShell';
import { naira } from '../estateLabels';
import ClienttErrorPage from '../../../components/ClienttErrorPage';
import { STEPS, STEP_OF } from '../purchase/PurchaseRoom';
import JourneyNav from './JourneyNav';
import StepPills from './StepPills';

const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16, marginBottom: 12 };
const DEAD = ['REJECTED', 'CANCELLED'];

/** One plain sentence on where the purchase stands. */
const SAYS = {
	PENDING_PAYMENT_VERIFICATION: 'We are checking your bank transfer.',
	PAYMENT_VERIFIED: 'Payment confirmed. Documents are next.',
	PENDING_DOCUMENT_REVIEW: 'We are reviewing your documents.',
	DOCUMENTS_APPROVED: 'Documents approved. The agreements are being prepared.',
	AGREEMENT_PENDING: 'The agreements are being prepared.',
	AGREEMENT_UPLOADED: 'Your agreement is ready.',
	COMPLETED: 'Complete. Arrange your keys with the company.',
	REJECTED: 'This purchase was not accepted.',
	CANCELLED: 'This purchase was cancelled.'
};

function PurchaseCard({ a }) {
	const home = a.property;
	const dead = DEAD.includes(a.status);
	const paid = a.totalAmountPaid || 0;
	const due = a.totalDue || a.agreedPrice;
	const percent = due ? Math.min(100, Math.round((paid / due) * 100)) : 0;
	// open the room the same way it was entered: from the accepted offer, or straight from a fixed-price home
	const to = a.offerId ? `/realestate/property-acquisition/${a.offerId}` : `/realestate/property-acquisition/${a.propertyId}?direct=1`;

	return (
		<div style={card} data-testid="purchase-card">
			<div className="flex gap-12">
				{home?.listingImages?.[0]?.url && <img src={home.listingImages[0].url} alt="" style={{ width: 110, height: 80, objectFit: 'cover', borderRadius: 12, flex: 'none' }} />}
				<div className="flex-1 min-w-0">
					<div className="text-16 font-extrabold" style={{ color: '#0f2a4a' }}>{home?.title}</div>
					<div className="text-18 font-extrabold" style={{ color: '#c2410c' }}>{naira(a.agreedPrice)}</div>
					<div className="text-13" style={{ color: '#64748b' }}>
						{a.planMonths ? `Installments over ${a.planMonths} months` : 'Paying in full'} · started {new Date(a.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
					</div>
				</div>
			</div>
			<StepPills steps={STEPS} step={STEP_OF[a.status] ?? 0} dead={dead} />
			<div className="text-14 mt-8" style={{ color: dead ? '#b91c1c' : '#334155' }}>{a.documentsAskedAgain ? 'We need your documents again.' : SAYS[a.status]}</div>
			{!dead && (
				<div className="mt-8">
					<div className="flex justify-between text-13 font-bold" style={{ color: '#0f2a4a' }}>
						<span>Paid {naira(paid)}</span>
						<span>of {naira(due)}</span>
					</div>
					<div style={{ height: 8, borderRadius: 8, background: '#e2e8f0', overflow: 'hidden' }}>
						<div style={{ width: `${percent}%`, height: '100%', background: '#16a34a' }} />
					</div>
				</div>
			)}
			{!dead && (
				<Link to={to} className="inline-block rounded-full px-16 py-8 text-14 font-bold mt-12" style={{ background: '#0f2a4a', color: '#fff', textDecoration: 'none' }}>
					{a.status === 'AGREEMENT_UPLOADED' ? 'Read your agreement' : 'Open purchase'}
				</Link>
			)}
		</div>
	);
}

/** The buyer's purchases, each with where it stands on the six steps and how much is paid. */
export default function MyPurchases() {
	const { data, isLoading, isError, refetch } = useMyAcquisitions();
	const list = data?.data?.acquisitions || [];
	let body;
	if (isLoading) body = <PageSkeleton title="Loading your purchases" body="cards" />;
	else if (isError) body = <ClienttErrorPage message="We could not load your purchases." onRetry={refetch} onBack={() => window.history.back()} />;
	else
		body = (
			<div data-testid="my-purchases">
				<div className="text-24 font-extrabold">Purchases</div>
				<div className="text-14 mb-12" style={{ color: '#64748b' }}>Every home you have started to buy, and where each one stands.</div>
				{list.length === 0 && <EmptyState variant="purchase" title="No purchases yet" text="When an offer is accepted, or you buy a fixed-price home, it appears here." actionLabel="Browse estates" to="/realestate/estates" />}
				{list.map((a) => <PurchaseCard key={a.id} a={a} />)}
			</div>
		);
	return <EstatesShell left={<JourneyNav active="Purchases" />}>{body}</EstatesShell>;
}
