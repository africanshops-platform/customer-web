import { Link, useParams } from 'react-router-dom';
import { confirm } from 'app/shared-components/confirm';
import { PageSkeleton } from 'app/shared-components/loading';
import { useCancelBulkRequest, useMyBulkRequest, useMyBulkRequests, usePretendPayBulkRequest } from 'app/configs/data/server-calls/auth/userapp/a_bulk/useBulkRequestsRepo';
import { Frame, Line, LIST, MyList, Photo, StandardLines } from './BulkParts';
import { bags, dayOf, naira, nowLine, stagesOf } from './bulkModel';

function Ask() {
	return (
		<section className="blk-hero">
			<Photo commodity="yellow-maize" />
			<div>
				<h1>Need more than one seller has?</h1>
				<p>Ask once. Sellers in one market fill it together, and every bag is checked before it leaves.</p>
			</div>
			<Link to={`${LIST}/new`} className="cmp-go" style={{ textDecoration: 'none' }}>Ask for goods</Link>
		</section>
	);
}

function Filling({ r }) {
	const offered = r.quantity - r.openQty;

	return (
		<section className="cmp-card">
			<h2>How it is filling</h2>
			<div className="blk-bar" role="img" aria-label={`${offered} of ${bags(r.quantity)} offered`}>
				{r.parts.map((p) => (
					<i key={p.seller} style={{ width: `${(p.quantity / r.quantity) * 100}%` }} />
				))}
			</div>
			<p className="cmp-m">{offered.toLocaleString('en-NG')} offered, {r.openQty.toLocaleString('en-NG')} still open{r.acceptAtLeast < r.quantity && `. You accept ${bags(r.acceptAtLeast)} or more`}.</p>
			{r.parts.length > 0 && (
				<table>
					<thead>
						<tr><th>Seller</th><th>Bags</th><th>Now</th></tr>
					</thead>
					<tbody>
						{r.parts.map((p) => (
							<tr key={p.seller}><td><b>Seller {p.seller}</b></td><td>{p.quantity.toLocaleString('en-NG')}</td><td>Offered</td></tr>
						))}
					</tbody>
				</table>
			)}
		</section>
	);
}

/** Pay always stays on the screen; while bulk payments are closed it is greyed with the reason. */
function Pay({ r }) {
	const pretend = usePretendPayBulkRequest();

	return (
		<section className="cmp-card hot">
			<h2>Pay to open it to sellers</h2>
			<Line label={`${bags(r.quantity)} at ${naira(r.unitPrice)}`} total>{naira(r.goodsTotal)}</Line>
			<p className="cmp-m">Inspection, delivery and the transaction fee are added here before you pay.</p>
			{!r.paymentOpen && <p className="blk-note">Payment for bulk requests is not open yet. Your request is saved and nothing has been taken from you.</p>}
			<div className="blk-foot">
				<button type="button" className="cmp-go" disabled>Pay</button>
				{r.paymentOpen && (
					<button type="button" className="blk-back" disabled={pretend.isLoading} onClick={() => pretend.mutate(r.id)}>Test only: open without paying</button>
				)}
			</div>
		</section>
	);
}

function Money({ r }) {
	const held = ['OPEN', 'CALLED'].includes(r.status);

	return (
		<section className="cmp-card">
			<h2>Where your money is</h2>
			<Line label="For the goods">{naira(r.goodsTotal)}</Line>
			<p className="cmp-m">{held ? 'Nothing has gone to any seller yet. They are paid after delivery and your 24 hours to check.' : 'We are not holding any money for this request.'}</p>
		</section>
	);
}

/** reg-329: the buyer's requests, and how the chosen one is filling. Sellers are numbers here, never names. */
export default function MyBulkRequests() {
	const { requestId } = useParams();
	const mine = useMyBulkRequests();
	const one = useMyBulkRequest(requestId);
	const cancel = useCancelBulkRequest();
	const r = requestId ? one.data : null;
	const none = mine.data && !mine.data.pages.some((p) => p?.data?.length);

	const askCancel = async () => {
		const ok = await confirm({
			title: 'Cancel this request?',
			message: 'No seller has offered yet, so you can cancel it free. Sellers will no longer see it.',
			confirmText: 'Yes, cancel it',
			tone: 'danger'
		});
		if (ok) cancel.mutate(r.id);
	};

	const centre = () => {
		if (!requestId) {
			return (
				<>
					<Ask />
					<section className="cmp-card">
						<h2>{none ? 'You have not asked for anything yet' : 'Choose a request to see how it is filling'}</h2>
						<p className="cmp-m">You need 200 bags and no seller has them all. You say the goods, the standard and the price, and several sellers each bring a part.</p>
					</section>
				</>
			);
		}
		if (one.isLoading) return <PageSkeleton title="Loading your request" subtitle="One moment" />;
		if (!r) {
			return (
				<section className="cmp-card">
					<h2>We could not open this request</h2>
					<p className="cmp-m">It may not be yours, or something went wrong. Please try again.</p>
					<button type="button" className="cmp-go" style={{ marginTop: 12 }} onClick={() => one.refetch()}>Try again</button>
				</section>
			);
		}
		return (
			<>
				<section className="blk-hero">
					<Photo commodity={r.commodity} />
					<div>
						<h1>{r.commodityName}, {bags(r.quantity)}</h1>
						<p>Request #{r.code}. Collected at {r.marketName}</p>
						<p>{nowLine(r)}</p>
					</div>
					<div className="n">
						Bags offered
						<b>{(r.quantity - r.openQty).toLocaleString('en-NG')} of {r.quantity.toLocaleString('en-NG')}</b>
					</div>
					{stagesOf(r.status).length > 0 && (
						<ol className="blk-stages">
							{stagesOf(r.status).map((s, i) => (
								<li key={s.label} className={s.state} aria-current={s.state === 'now' ? 'step' : undefined}>
									<i>{s.state === 'done' ? '✓' : i + 1}</i>
									{s.label}
								</li>
							))}
						</ol>
					)}
				</section>
				{r.status === 'DRAFT' ? <Pay r={r} /> : <Filling r={r} />}
				<section className="cmp-card">
					<h2>What you asked for</h2>
					<Line label="Goods">{bags(r.quantity)} of {r.unitKg} kg</Line>
					<Line label="Price for one bag">{naira(r.unitPrice)}</Line>
					<Line label="Delivered to">{r.deliverTo}</Line>
					<Line label="Sellers can offer">{r.closesAt ? `until ${dayOf(r.closesAt)}` : `for ${r.openDays} days after you pay`}</Line>
					<Line label="Smallest part">{bags(r.minPart)}</Line>
				</section>
			</>
		);
	};

	return (
		<Frame
			title={r ? `${r.commodityName}, ${bags(r.quantity)}` : 'Bulk requests'}
			back={Boolean(requestId)}
			left={
				<>
					<MyList query={mine} current={requestId} />
					{requestId && <Link to={`${LIST}/new`} className="cmp-go" style={{ textAlign: 'center', textDecoration: 'none' }}>Ask for goods</Link>}
				</>
			}
			right={
				<>
					{r && <Money r={r} />}
					{r && (
						<section className="cmp-card">
							<h2>Your standard</h2>
							<StandardLines standard={r.standard} />
						</section>
					)}
					<section className="cmp-card">
						<h2>{r ? 'If you change your mind' : 'How it works'}</h2>
						{r ? (
							<>
								<p className="cmp-m">
									{r.canCancel ? 'You can cancel free until the first seller offers.' : 'This request can no longer be cancelled.'}
								</p>
								<button type="button" className="blk-back" style={{ marginTop: 10 }} disabled={!r.canCancel || cancel.isLoading} onClick={askCancel}>Cancel this request</button>
							</>
						) : (
							<ol className="cmp-m" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
								<li>You ask and pay. We hold the money.</li>
								<li>Sellers offer parts until it is full.</li>
								<li>Every part is checked at the warehouse.</li>
								<li>It comes to you as one order.</li>
							</ol>
						)}
					</section>
				</>
			}
		>
			{centre()}
		</Frame>
	);
}
