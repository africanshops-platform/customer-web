import { Link } from 'react-router-dom';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import InfiniteList from 'app/shared-components/infinite/InfiniteList';
import { Pill } from '../buz-disputes/ComplaintParts';
import { bags, PHOTOS, standardRows, STATUS } from './bulkModel';
import '../buz-disputes/complaint.css';
import './bulk.css';

export const LIST = '/bulk-requests/user';

export function Photo({ commodity, ...rest }) {
  return PHOTOS.includes(commodity) ? <img src={`/assets/images/bulk/${commodity}.jpg`} alt="" {...rest} /> : null
}

export function Line({ label, children, total }) {
  return <div className={`blk-line${total ? ' total' : ''}`}>
		<span>{label}</span>
		<b>{children}</b>
	</div>
}

export function StandardLines({ standard }) {
  return <>
		{standardRows(standard).map(([label, value]) => (
			<Line key={label} label={label}>{value}</Line>
		))}
		{standard.note && <p className="cmp-m">“{standard.note}”</p>}
	</>
}

/** The platform frame: left and right change, the centre is what the page is for. */
export function Frame({ title, back, left, children, right }) {
	return (
		<FusePageSimpleWithMargin
			scroll="content"
			header={
				<div className="w-full bg-white px-16 py-12 md:px-24" style={{ color: '#111827', borderBottom: '1px solid #e5e7eb' }}>
					{back && <Link to={LIST} style={{ color: '#4b5563', fontSize: 13 }}>← My bulk requests</Link>}
					<div style={{ fontSize: 18, fontWeight: 800 }}>{title}</div>
				</div>
			}
			content={
				<div className="cmp blk">
					<div className="cmp-col blk-left">{left}</div>
					<div className="cmp-col blk-main">{children}</div>
					<div className="cmp-col blk-right">{right}</div>
				</div>
			}
		/>
	);
}

export function MyList({ query, current }) {
	const rows = (query.data?.pages ?? []).flatMap((p) => p?.data ?? []);

	return (
		<section className="cmp-card blk-mine">
			<h2>My bulk requests</h2>
			{query.isLoading && <p className="cmp-m">Loading…</p>}
			{query.isError && <p className="cmp-m">Could not be loaded. <button type="button" style={{ fontWeight: 700 }} onClick={() => query.refetch()}>Try again</button></p>}
			{query.data && !rows.length && <p className="cmp-m">None yet.</p>}
			{rows.map((r) => (
				<Link key={r.id} to={`${LIST}/${r.id}/view`} className={`cmp-it${r.id === current ? ' on' : ''}`}>
					<div>
						<b>{r.commodityName}, {bags(r.quantity)}</b>
						<Pill {...(STATUS[r.status] ?? { label: r.status })} small />
					</div>
				</Link>
			))}
			<InfiniteList
				hasNextPage={query.hasNextPage}
				isFetchingNextPage={query.isFetchingNextPage}
				fetchNextPage={query.fetchNextPage}
				shown={rows.length}
			/>
		</section>
	);
}
