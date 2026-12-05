import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { styled } from '@mui/material/styles';
import { mySupportTickets } from 'app/configs/data/client/RepositoryAuthClient';
import SealedDetailDrawer from 'app/shared-components/sealed/SealedDetailDrawer';
import PillSwitch from '../shared-directory/PillSwitch';
import ActivitySidebar, { ACTIVITY } from './ActivitySidebar';
import GetHelp from '../shared-help/GetHelp';
import { STATUS } from '../shared-help/help';
import '../shared-directory/directory.css';
import './activity.css';

const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
	'& .FusePageSimple-header': {
		backgroundColor: theme.palette.background.paper,
		borderBottomWidth: 1,
		borderStyle: 'solid',
		borderColor: theme.palette.divider
	}
}));

const TABS = [
	{ key: 'open', label: 'In progress' },
	{ key: 'unpaid', label: 'To pay', hideWhenEmpty: true },
	{ key: 'done', label: 'Completed' },
	{ key: 'cancelled', label: 'Cancelled' }
];

function OrderRow({ card, onSealed, onRefund, refunding }) {
	return (
		<article className="afa-order">
			<div className="afa-top">
				<div className="afa-av" style={card.image ? { backgroundImage: `url("${card.image}")` } : undefined}>{card.image ? '' : card.icon}</div>
				<div className="afa-what">
					<h4>{card.title}</h4>
					<small>{card.sub}</small>
				</div>
				<div className="afa-r">
					<strong>{card.price}</strong>
					<span className={`agh-pill ${card.tone}`}>{card.state}</span>
				</div>
			</div>
			{card.steps && (
				<ol className="afa-track">
					{card.steps.map((s, i) => (
						<li key={s} className={i < card.done ? 'd' : ''}>{s}</li>
					))}
				</ol>
			)}
			<div className="afa-acts">
				{card.sealed && (
					<button type="button" className="afa-btn" onClick={() => onSealed(card.sealed)}>View details</button>
				)}
				{card.to && (
					<Link className="afa-btn" to={card.to}>{card.action || 'View'}</Link>
				)}
				{card.refundId && (
					<button type="button" className="afa-btn alt" disabled={refunding} onClick={() => onRefund(card.refundId)}>
						Request refund
					</button>
				)}
				{card.help && <GetHelp {...card.help} label={card.title} />}
			</div>
		</article>
	);
}

/**
 * "My activity" (reg-091): one layout for goods, food, stays and repair jobs. The tab and the search stay in the address,
 * so reload and Back return to them.
 */
function ActivityPage({ kind, noun, cards, isLoading, isError, browse, sealedDetail, onRefund, refunding }) {
	const [params, setParams] = useSearchParams();
	const tab = params.get('tab') || 'open';
	const find = params.get('find') || '';
	const [sealed, setSealed] = useState(null);
	const set = (key, value) => {
		const next = new URLSearchParams(params);
		if (value) next.set(key, value);
		else next.delete(key);
		setParams(next, { replace: true });
	};
	const words = find.trim().toLowerCase();
	const count = (key) => cards.filter((c) => c.group === key).length;
	const shown = cards.filter((c) => c.group === tab && (!words || `${c.title} ${c.sub}`.toLowerCase().includes(words)));
	const running = count('open');
	const mine = useQuery('help-mine', mySupportTickets);
	const requests = (mine.data?.data?.items || []).slice(0, 4);

	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const [leftOpen, setLeftOpen] = useState(!isMobile);
	const [rightOpen, setRightOpen] = useState(!isMobile);
	useEffect(() => {
		setLeftOpen(!isMobile);
		setRightOpen(!isMobile);
	}, [isMobile]);

	const header = (
		<div className="afa-head">
			<button type="button" onClick={() => setLeftOpen(!leftOpen)}>☰ Menu</button>
			<PillSwitch
				options={TABS.filter((t) => !t.hideWhenEmpty || count(t.key) || tab === t.key).map((t) => ({ key: t.key, label: t.label, count: count(t.key) || undefined }))}
				value={tab}
				onChange={(key) => set('tab', key === 'open' ? '' : key)}
			/>
			<button type="button" onClick={() => setRightOpen(!rightOpen)}>🛟 Help</button>
		</div>
	);

	const content = (
		<div className="afa">
			<div className="afa-hero">
				<div>
					<h1>{isLoading ? `Fetching your ${noun}s…` : running ? `${running} ${noun}${running > 1 ? 's' : ''} in progress` : `No ${noun} in progress`}</h1>
					<p>Follow each step here. Need a hand? Get help is on every {noun}.</p>
				</div>
				<span aria-hidden>{ACTIVITY.find((a) => a.kind === kind)?.icon}</span>
			</div>
			{isError && <div className="afd-empty">Your {noun}s could not be loaded just now. Please try again.</div>}
			{!isLoading && !isError && !shown.length && (
				<div className="afd-empty">
					{words ? `Nothing matches "${find}" here.` : `No ${noun}s here.`} <Link to={browse.to}>{browse.label} →</Link>
				</div>
			)}
			{shown.map((card) => (
				<OrderRow key={card.key} card={card} onSealed={setSealed} onRefund={onRefund} refunding={refunding} />
			))}
			{sealedDetail && <SealedDetailDrawer open={Boolean(sealed)} onClose={() => setSealed(null)} detail={sealed ? sealedDetail(sealed) : null} />}
		</div>
	);

	return (
		<Root
			header={header}
			content={content}
			leftSidebarOpen={leftOpen}
			leftSidebarOnClose={() => setLeftOpen(false)}
			leftSidebarContent={
				<ActivitySidebar
					kind={kind}
					stats={[
						{ label: 'In progress', value: isLoading ? '…' : running },
						{ label: 'Completed', value: isLoading ? '…' : count('done') }
					]}
				>
					<div className="aac-search">
						<span aria-hidden>🔎</span>
						<input className="afa-find" value={find} onChange={(e) => set('find', e.target.value)} placeholder="Name or order number" aria-label="Find" />
					</div>
				</ActivitySidebar>
			}
			rightSidebarOpen={rightOpen}
			rightSidebarOnClose={() => setRightOpen(false)}
			rightSidebarContent={
				<div className="agh-side">
					<h3>🛟 Need help?</h3>
					<p>Press Get help on the {noun}, or send a general request.</p>
					<Link to="/help/new" className="agh-new">Start a request</Link>
					<h3>My help requests</h3>
					{!requests.length && <p>Nothing yet.</p>}
					{requests.map((t) => (
						<Link key={t.id} to={`/help/${t.id}`} className="agh-ticket">
							<b>{t.subject}</b>
							<small>{t.relatedLabel}</small>
							<span className={`agh-pill ${(STATUS[t.status] || STATUS.OPEN).tone}`}>{(STATUS[t.status] || STATUS.OPEN).label}</span>
						</Link>
					))}
				</div>
			}
			scroll="content"
		/>
	);
}

export default ActivityPage;
