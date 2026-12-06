import EmptyState from 'app/shared-components/empty/EmptyState';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMyFavorites } from 'app/configs/data/server-calls/auth/userapp/a_estates/useShortlistRepo';
import { usePaymentPlans } from 'app/configs/data/server-calls/auth/userapp/a_estates/usePropertyAcquisitionRepo';
import PageSkeleton from 'app/shared-components/loading/PageSkeleton';
import EstatesShell from '../EstatesShell';
import EstatesMap from '../EstatesMap';
import { naira } from '../estateLabels';
import { fieldStyle } from '../home/SidePanel';
import ClienttErrorPage from '../../../components/ClienttErrorPage';
import JourneyNav from './JourneyNav';

const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16, marginBottom: 12 };
const chip = (on) => ({ padding: '8px 16px', borderRadius: 999, fontWeight: 800, fontSize: 14, border: `1px solid ${on ? '#0f2a4a' : '#e2e8f0'}`, background: on ? '#0f2a4a' : '#fff', color: on ? '#fff' : '#0f2a4a' });

function Figure({ label, value, big }) {
	return (
		<div className="rounded-xl p-12" style={{ background: '#f8fafc', flex: '1 1 150px' }}>
			<div className="text-12 font-bold" style={{ color: '#64748b' }}>{label}</div>
			<div className={`${big ? 'text-22' : 'text-17'} font-extrabold`} style={{ color: big ? '#c2410c' : '#0f2a4a' }}>{value}</div>
		</div>
	);
}

/** Drawing screen 13: the same terms as the purchase room, worked out by the server, so the figures planned with are the figures paid. */
export default function PlanPayment() {
	const [search, setSearch] = useSearchParams();
	const favs = useMyFavorites();
	const saved = useMemo(() => (favs.data?.data?.payload || []).map((f) => f.property).filter((h) => h && h.propertyUseCase === 'SALE'), [favs.data]);
	const propertyId = search.get('propertyId') || saved[0]?.id || '';
	const planQuery = usePaymentPlans(propertyId);
	const data = planQuery.data?.data;
	const plans = data?.plans || [];
	const [down, setDown] = useState(0.2);
	const [months, setMonths] = useState(12);
	const rates = [...new Set(plans.map((p) => p.downRate))];
	const lengths = [...new Set(plans.map((p) => p.months))];
	useEffect(() => {
		if (plans.length && !plans.some((p) => p.downRate === down && p.months === months)) {
			setDown(plans[0].downRate);
			setMonths(plans[0].months);
		}
	}, [plans, down, months]);
	const plan = plans.find((p) => p.downRate === down && p.months === months);
	const home = data?.home;
	const items = home?.latitude ? [{ id: data.propertyId, lat: Number(home.latitude), lng: Number(home.longitude), name: home.title }] : [];
	const pickHome = (id) => setSearch({ propertyId: id }, { replace: true });
	const purchaseTo = data ? `/realestate/property-acquisition/${data.propertyId}?direct=1${plan ? `&plan=${Math.round(plan.downRate * 100)}-${plan.months}` : ''}` : '#';

	let body;
	if (favs.isLoading || (propertyId && planQuery.isLoading)) body = <PageSkeleton title="Working out your plan" body="cards" />;
	else if (!propertyId)
		body = <EmptyState variant="heart" title="Pick a home to plan" text="Save a home you like, then come back to see what it would cost each month." actionLabel="Browse homes for sale" to="/realestate/listings?use=SALE" />;
	else if (planQuery.isError) body = <ClienttErrorPage message="We could not work out a plan for this home. It may no longer be for sale." onRetry={planQuery.refetch} onBack={() => window.history.back()} />;
	else
		body = (
			<div data-testid="plan-payment">
				<div className="text-24 font-extrabold">Plan your payment</div>
				<div className="text-14 mb-12" style={{ color: '#64748b' }}>Pick a home, a deposit and a length. The interest is 15% a year on what is left after the deposit.</div>
				<div style={card}>
					<div className="flex gap-12 items-center">
						{home?.image && <img src={home.image} alt="" style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 12 }} />}
						<div className="flex-1 min-w-0">
							<div className="text-16 font-extrabold" style={{ color: '#0f2a4a' }}>{home?.title}</div>
							<div className="text-18 font-extrabold" style={{ color: '#c2410c' }}>
								{naira(data.agreedPrice)}
								{data.legalFee > 0 && <span className="text-13 font-semibold" style={{ color: '#64748b' }}> + transaction fee {naira(data.legalFee)}</span>}
							</div>
							<span className="text-12 font-extrabold rounded-full px-10 py-4" style={{ background: plans.length ? '#dcfce7' : '#fee2e2', color: plans.length ? '#166534' : '#991b1b' }}>
								{plans.length ? 'Pay by installments allowed' : 'Pay in full only'}
							</span>
						</div>
					</div>
					{saved.length > 1 && (
						<select aria-label="Change home" data-testid="plan-home" value={propertyId} onChange={(e) => pickHome(e.target.value)} style={fieldStyle}>
							{saved.map((h) => <option key={h.id} value={h.id}>{h.title} · {naira(h.price)}</option>)}
						</select>
					)}
				</div>
				{plans.length > 0 ? (
					<>
						<div style={card}>
							<div className="text-14 font-extrabold mb-8">Initial deposit</div>
							<div className="flex gap-8 mb-12" data-testid="plan-deposits">
								{rates.map((r) => <button key={r} type="button" style={chip(r === down)} onClick={() => setDown(r)}>{Math.round(r * 100)}%</button>)}
							</div>
							<div className="text-14 font-extrabold mb-8">Pay the rest over</div>
							<div className="flex gap-8" data-testid="plan-months">
								{lengths.map((m) => <button key={m} type="button" style={chip(m === months)} onClick={() => setMonths(m)}>{m} months</button>)}
							</div>
						</div>
						{plan && (
							<div style={card} data-testid="plan-result">
								<div className="text-14 font-bold mb-8" style={{ color: '#64748b' }}>With {Math.round(plan.downRate * 100)}% down over {plan.months} months</div>
								<div className="text-28 font-extrabold mb-12" style={{ color: '#0f2a4a' }}>{naira(plan.monthly)} <span className="text-15 font-semibold">a month</span></div>
								<div className="flex flex-wrap gap-8">
									<Figure label="Pay now (deposit)" value={naira(plan.deposit)} />
									<Figure label="Interest in the plan" value={naira(plan.interest)} />
									<Figure label="Total with interest" value={naira(plan.total)} />
									<Figure label="Pay in full instead" value={naira(data.totalDue)} />
								</div>
								{data.priceMode === 'FIXED' ? (
									<Link to={purchaseTo} data-testid="plan-start" className="block text-center rounded-full py-12 mt-12 font-extrabold" style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', color: '#fff', textDecoration: 'none' }}>
										Start my purchase with this plan
									</Link>
								) : (
									<div className="rounded-xl p-12 mt-12 text-13" style={{ background: '#fff7ed', color: '#9a3412' }}>
										The seller is open to offers on this home. Make an offer first; once it is accepted you can choose this plan in the purchase room.
										<div className="mt-8"><Link to={`/realestate/listings/${home?.slug}/view`} className="font-extrabold" style={{ color: '#0f2a4a' }}>View home and make an offer</Link></div>
									</div>
								)}
								<div className="text-12 mt-8" style={{ color: '#64748b' }}>A late payment gets 7 days of grace, then 2% a month on what is overdue.</div>
							</div>
						)}
						<div style={card}>
							<div className="text-16 font-extrabold mb-8">All the plans for this home</div>
							<table style={{ width: '100%', borderCollapse: 'collapse' }} data-testid="plan-table">
								<thead>
									<tr className="text-12" style={{ color: '#64748b', textAlign: 'left' }}>
										<th className="py-6">Deposit</th><th>Months</th><th>Interest</th><th>Total</th><th>Pay now</th><th>Monthly</th>
									</tr>
								</thead>
								<tbody>
									{plans.map((p) => (
										<tr key={`${p.downRate}-${p.months}`} className="text-13" style={{ borderTop: '1px solid #f1f5f9', fontWeight: p === plan ? 800 : 500, background: p === plan ? '#fff7ed' : 'transparent' }}>
											<td className="py-6">{Math.round(p.downRate * 100)}%</td><td>{p.months}</td><td>{naira(p.interest)}</td><td>{naira(p.total)}</td><td>{naira(p.deposit)}</td><td>{naira(p.monthly)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</>
				) : (
					<div style={card} data-testid="plan-full-only">
						<div className="text-16 font-extrabold">Pay in full only</div>
						<div className="text-14" style={{ color: '#64748b' }}>This company has not opened this home to installments. The full price with the transaction fee is {naira(data.totalDue)}.</div>
					</div>
				)}
				<div className="text-12" style={{ color: '#64748b' }}>Nothing is promised until the finance team confirms your transfer.</div>
			</div>
		);

	return <EstatesShell left={<JourneyNav active="Plan a payment" />} right={<EstatesMap items={items} />}>{body}</EstatesShell>;
}
