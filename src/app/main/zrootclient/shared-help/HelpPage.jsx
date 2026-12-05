import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { styled } from '@mui/material/styles';
import { createSupportTicket, mySupportTickets, replySupportTicket, supportTicket } from 'app/configs/data/client/RepositoryAuthClient';
import { STATUS, ticketBody, TOPICS, TYPE_NAMES } from './help';
import './help.css';

const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
	'& .FusePageSimple-header': {
		backgroundColor: theme.palette.background.paper,
		borderBottomWidth: 1,
		borderStyle: 'solid',
		borderColor: theme.palette.divider
	}
}));

const ACTIVITY = [
	{ icon: '🛍️', label: 'Goods', to: '/marketplace/user/orders' },
	{ icon: '🍲', label: 'Food', to: '/foodmarts/user/food-orders' },
	{ icon: '🏨', label: 'Stays', to: '/bookings/my-reservations' },
	{ icon: '🔧', label: 'Repair jobs', to: '/engineering/my-bookings' }
];

const said = (error, fallback) => {
	const m = error?.response?.data?.message;
	return (Array.isArray(m) ? m[0] : m) || fallback;
};

function Pill({ status }) {
	const s = STATUS[status] || STATUS.OPEN;
	return <span className={`afh-pill ${s.tone}`}>{s.label}</span>;
}

function NewRequest() {
	const [params, setParams] = useSearchParams();
	const { state } = useLocation();
	const navigate = useNavigate();
	const client = useQueryClient();
	const type = TYPE_NAMES[params.get('type')] ? params.get('type') : '';
	const id = params.get('id') || '';
	const topic = params.get('topic') || '';
	const items = state?.items || [];
	const [itemIds, setItemIds] = useState([]);
	const [body, setBody] = useState('');
	const send = useMutation(() => createSupportTicket(ticketBody({ type, id, topic, itemIds, body })), {
		onSuccess: ({ data }) => {
			client.invalidateQueries('help-mine');
			navigate(`/help/${data.id}`, { replace: true });
		}
	});
	const pick = (key) => {
		const next = new URLSearchParams(params);
		next.set('topic', key);
		setParams(next, { replace: true, state });
	};

	return (
		<>
			<div className="afh-hero">
				<span aria-hidden>🛟</span>
				<div>
					<h1>{state?.label ? `Help with ${state.label}` : type ? `Help with your ${TYPE_NAMES[type]}` : 'How can we help?'}</h1>
					<p>Tell us what went wrong. Our replies appear here, in your help requests.</p>
				</div>
			</div>
			<h3>What is wrong?</h3>
			<div className="afh-topics">
				{TOPICS.map((t) => (
					<button type="button" key={t.key} className={topic === t.key ? 'on' : ''} aria-pressed={topic === t.key} onClick={() => pick(t.key)}>
						<span aria-hidden>{t.icon}</span>
						{t.label}
					</button>
				))}
			</div>
			{items.length > 0 && (
				<div className="afh-card">
					<b>Which items? (optional)</b>
					{items.map((item) => (
						<label key={item.id}>
							<input
								type="checkbox"
								checked={itemIds.includes(item.id)}
								onChange={(e) => setItemIds(e.target.checked ? [...itemIds, item.id] : itemIds.filter((x) => x !== item.id))}
							/>
							{item.name}
						</label>
					))}
				</div>
			)}
			<textarea value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)} placeholder="Describe what happened" aria-label="Describe what happened" />
			{send.isError && <p role="alert" className="afh-error">{said(send.error, 'Your request was not sent. Please try again.')}</p>}
			<button type="button" className="afh-send" disabled={!topic || !body.trim() || send.isLoading} onClick={() => send.mutate()}>
				{send.isLoading ? 'Sending…' : 'Send request'}
			</button>
		</>
	);
}

function Thread({ ticketId }) {
	const client = useQueryClient();
	const [reply, setReply] = useState('');
	const ticket = useQuery(['help-ticket', ticketId], () => supportTicket(ticketId), { refetchInterval: 30000 });
	const send = useMutation(() => replySupportTicket(ticketId, reply.trim()), {
		onSuccess: () => {
			setReply('');
			client.invalidateQueries(['help-ticket', ticketId]);
			client.invalidateQueries('help-mine');
		}
	});
	const t = ticket.data?.data;
	if (ticket.isLoading) return <div className="afh-card">Opening your request…</div>;
	if (!t) return <div className="afh-card">We could not open this request.</div>;

	return (
		<>
			<div className="afh-hero">
				<span aria-hidden>💬</span>
				<div>
					<h1>{t.subject}</h1>
					<p>
						{[t.relatedLabel, ...(t.relatedItemNames || [])].filter(Boolean).join(' · ')} <Pill status={t.status} />
					</p>
				</div>
			</div>
			{(t.messages || []).map((m) => (
				<div key={m.id} className={m.senderType === 'ADMIN' ? 'afh-msg' : 'afh-msg me'}>
					{m.body}
					<small>
						{m.senderType === 'ADMIN' ? 'AfricanShops support' : 'You'} · {new Date(m.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
					</small>
				</div>
			))}
			{send.isError && <p role="alert" className="afh-error">{said(send.error, 'Your reply was not sent. Please try again.')}</p>}
			{t.status === 'CLOSED' ? (
				<div className="afh-card">This request is closed. Start a new one if you still need help.</div>
			) : (
				<form
					className="afh-reply"
					onSubmit={(e) => {
						e.preventDefault();
						if (reply.trim() && !send.isLoading) send.mutate();
					}}
				>
					<input value={reply} maxLength={2000} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply…" aria-label="Write a reply" />
					<button type="submit" disabled={!reply.trim() || send.isLoading}>Send</button>
				</form>
			)}
		</>
	);
}

/** Get help (reg-090): the same three areas as the service pages. Left: my activity. Centre: new request or thread. Right: my requests. */
function HelpPage() {
	const { ticketId } = useParams();
	const { pathname } = useLocation();
	const [params] = useSearchParams();
	const isNew = pathname.endsWith('/help/new') || !ticketId;
	const mine = useQuery('help-mine', mySupportTickets);
	const list = mine.data?.data?.items || [];
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const [leftOpen, setLeftOpen] = useState(!isMobile);
	const [rightOpen, setRightOpen] = useState(!isMobile);
	useEffect(() => {
		setLeftOpen(!isMobile);
		setRightOpen(!isMobile);
	}, [isMobile]);

	return (
		<Root
			header={
				<div className="afh-head">
					<button type="button" onClick={() => setLeftOpen(!leftOpen)}>☰ My activity</button>
					<b>Get help</b>
					<button type="button" onClick={() => setRightOpen(!rightOpen)}>My requests</button>
				</div>
			}
			content={<div className="afh">{isNew ? <NewRequest key={params.get('id') || 'general'} /> : <Thread key={ticketId} ticketId={ticketId} />}</div>}
			leftSidebarOpen={leftOpen}
			leftSidebarOnClose={() => setLeftOpen(false)}
			leftSidebarContent={
				<nav className="afh-side">
					<h3>My activity</h3>
					{ACTIVITY.map((a) => (
						<Link key={a.to} to={a.to}>
							{a.icon} {a.label}
						</Link>
					))}
				</nav>
			}
			rightSidebarOpen={rightOpen}
			rightSidebarOnClose={() => setRightOpen(false)}
			rightSidebarContent={
				<div className="afh-side">
					<h3>My help requests</h3>
					<Link to="/help/new" className="afh-new">+ New request</Link>
					{mine.isLoading && <p>Loading…</p>}
					{mine.isError && <p>Your requests could not be loaded.</p>}
					{mine.isSuccess && !list.length && <p>Nothing yet.</p>}
					{list.map((t) => (
						<Link key={t.id} to={`/help/${t.id}`} className={t.id === ticketId ? 'afh-ticket on' : 'afh-ticket'}>
							<b>{t.subject}</b>
							<small>{t.relatedLabel || new Date(t.createdAt).toLocaleDateString('en-GB')}</small>
							<Pill status={t.status} />
						</Link>
					))}
				</div>
			}
			scroll="content"
		/>
	);
}

export default HelpPage;
