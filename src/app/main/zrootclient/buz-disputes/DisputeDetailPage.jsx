import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import { PageSkeleton } from 'app/shared-components/loading';
import { useAddDisputeNote, useGetMyDisputeDetail, useGetMyDisputes } from 'app/configs/data/server-calls/auth/userapp/a_disputes/useDisputesRepo';
import { ComplaintAbout, ComplaintMoney, ComplaintPhotos, ComplaintSideList, ComplaintTalk, SideNote, nextOf } from './ComplaintParts';
import { isOpen } from './complaintModel';

const LIST = '/disputes/user/my-disputes';

/** One complaint, as the buyer sees it (reg-437): my complaints left, the complaint centre, the money and what happens next right. */
function DisputeDetailPage() {
	const { disputeId } = useParams();
	const { data, isLoading, isError, refetch } = useGetMyDisputeDetail(disputeId);
	const c = data?.data;
	const [group, setGroup] = useState(null);
	const shown = group ?? (c && !isOpen(c) ? 'decided' : 'open');
	const list = useGetMyDisputes({ page: 1, limit: 20, group: shown }, { enabled: Boolean(c) || isError });
	const addNote = useAddDisputeNote();
	const orderTo = `/marketplace/user/orders/${c?.item?.orderId}/view-order`;
	useEffect(() => setGroup(null), [disputeId]);

	const centre = () => {
		if (isLoading) return <PageSkeleton title="Loading your complaint" subtitle="One moment" />;
		if (!c) {
			return (
				<section className="cmp-card">
					<h2>We could not open this complaint</h2>
					<p className="cmp-m">It may not be yours, or something went wrong. Please try again.</p>
					<button type="button" className="cmp-go" style={{ marginTop: 12 }} onClick={() => refetch()}>Try again</button>
				</section>
			);
		}
		return (
			<>
				<ComplaintAbout c={c} side="BUYER" orderTo={orderTo} />
				<ComplaintPhotos c={c} />
				<ComplaintTalk
					key={c.id}
					c={c}
					side="BUYER"
					sending={addNote.isLoading}
					onSend={(note, done) => addNote.mutate({ disputeId, note }, { onSuccess: done })}
				/>
			</>
		);
	};

	return (
		<FusePageSimpleWithMargin
			scroll="content"
			header={
				<div className="w-full bg-white px-16 py-12 md:px-24" style={{ color: '#111827', borderBottom: '1px solid #e5e7eb' }}>
					<Link to={LIST} style={{ color: '#4b5563', fontSize: 13 }}>← My complaints</Link>
					<h1 style={{ fontSize: 18, fontWeight: 800 }}>{c?.subject ?? 'Complaint'}</h1>
				</div>
			}
			content={
				<div className="cmp">
					<div className="cmp-col cmp-list">
						<ComplaintSideList
							title="My complaints"
							list={list.data?.data}
							loading={list.isLoading}
							failed={list.isError}
							group={shown}
							onGroup={setGroup}
							current={disputeId}
							linkTo={(id) => `${LIST}/${id}/view`}
							allTo={LIST}
						/>
					</div>
					<div className="cmp-col cmp-main">{centre()}</div>
					<div className="cmp-col cmp-money">
						{c && <ComplaintMoney c={c} side="BUYER" />}
						{c && isOpen(c) && (
							<SideNote title="What can happen">
								{nextOf(c, 'BUYER')} You are refunded, or the seller is paid. Support writes the reason here.
							</SideNote>
						)}
						<SideNote title="Need help?">
							{c?.item && <><Link to={orderTo} className="cmp-link">Go to the order</Link>, or </>}
							<Link to="/help/new" className="cmp-link">{c?.item ? 'message support' : 'Message support'}</Link>.
						</SideNote>
					</div>
				</div>
			}
		/>
	);
}

export default DisputeDetailPage;
