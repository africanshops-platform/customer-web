import EmptyState from 'app/shared-components/empty/EmptyState';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMyConversations, useMyEnquiry, useSendEnquiry } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEnquiryRepo';
import { useGetMyOffers } from 'app/configs/data/server-calls/auth/userapp/a_estates/useOffersRepo';
import { useGetMyInspectionSchedules } from 'app/configs/data/server-calls/auth/userapp/a_estates/useInspectionScheduleRepo';
import PageSkeleton from 'app/shared-components/loading/PageSkeleton';
import EstatesShell from '../EstatesShell';
import { naira } from '../estateLabels';
import ClienttErrorPage from '../../../components/ClienttErrorPage';
import JourneyNav from './JourneyNav';

const NAVY = '#0f2a4a';
const QUICK = ['Is the price negotiable?', 'Is the title document available?', 'Can I pay by installments?'];
const when = (d) => new Date(d).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });

function Bubble({ mine, at, who, children }) {
	return (
		<div className={`flex mb-8 ${mine ? 'justify-end' : 'justify-start'}`}>
			<div className="rounded-2xl px-12 py-8 text-14" style={{ maxWidth: '78%', background: mine ? NAVY : '#fff', color: mine ? '#fff' : '#1e293b', border: mine ? 0 : '1px solid #e2e8f0' }}>
				{children}
				<div className="text-11 mt-2" style={{ opacity: 0.6 }}>{who} · {when(at)}</div>
			</div>
		</div>
	);
}

/** The open conversation: the thread, quick questions and the box to write in. */
function Thread({ thread, offer, viewing }) {
	const live = useMyEnquiry(thread.propertyId, true, true);
	const send = useSendEnquiry(thread.propertyId);
	const [text, setText] = useState('');
	const end = useRef(null);
	const messages = live.data?.data?.messages || [];
	useEffect(() => {
		const box = end.current?.parentElement;
		if (box) box.scrollTop = box.scrollHeight;
	}, [messages.length]);
	const submit = (value = text) => {
		const body = value.trim();
		if (body) send.mutate({ text: body }, { onSuccess: () => setText('') });
	};
	return (
		<div className="flex flex-col" style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, height: '100%', minHeight: 0, overflow: 'hidden' }} data-testid="thread">
			<div className="p-14 flex flex-wrap items-center gap-12" style={{ borderBottom: '1px solid #e2e8f0', flex: 'none' }} data-testid="thread-context">
				<div className="flex-1 min-w-0">
					<div className="text-17 font-extrabold truncate" style={{ color: NAVY }}>{thread.propertyTitle || 'A home'}</div>
					<div className="text-13" style={{ color: '#64748b' }}>
						{thread.price ? `${naira(thread.price)} · ` : ''}{thread.companyName}
					</div>
					<div className="text-13 mt-2" style={{ color: '#334155' }}>
						{viewing && <span className="mr-12">📅 Viewing · {new Date(viewing.scheduledDate).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, {viewing.scheduledTimeSlot}</span>}
						{offer && <span>💬 Offer · {String(offer.status).toLowerCase()} · {naira(offer.offerAmount)}</span>}
					</div>
				</div>
				<div className="flex gap-8">
					<Link to={`/realestate/listings/${thread.slug || ''}/view`} className="rounded-full px-14 py-6 text-13 font-bold" style={{ border: '1px solid #cbd5e1', color: NAVY, textDecoration: 'none' }}>View home</Link>
					{offer && <Link to="/realestate/my-offers" className="rounded-full px-14 py-6 text-13 font-bold" style={{ background: NAVY, color: '#fff', textDecoration: 'none' }}>Open my offer</Link>}
				</div>
			</div>
			<div className="flex-1 overflow-auto p-14" style={{ background: '#f8fafc', minHeight: 0 }} data-testid="thread-messages">
				{live.isLoading && <div className="text-14" style={{ color: '#64748b' }}>Loading the conversation</div>}
				{messages.map((m) => <Bubble key={`${m.at}-${m.text}`} mine={m.from === 'BUYER'} at={m.at} who={m.from === 'BUYER' ? 'You' : thread.companyName}>{m.text}</Bubble>)}
				<div ref={end} />
			</div>
			<div className="flex gap-6 px-14 pt-10" style={{ flex: 'none', borderTop: '1px solid #e2e8f0', overflowX: 'auto' }}>
				{QUICK.map((q) => <button key={q} type="button" onClick={() => submit(q)} disabled={send.isLoading} className="rounded-full px-12 py-6 text-13 font-semibold" style={{ whiteSpace: 'nowrap', background: '#fff7ed', color: '#c2410c', border: '1px solid #fdba74' }}>{q}</button>)}
			</div>
			<form className="flex gap-8 p-12" style={{ flex: 'none' }} onSubmit={(e) => { e.preventDefault(); submit(); }}>
				<input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a message to the company…" className="flex-1 rounded-full px-14 py-10 text-14" style={{ border: '1px solid #cbd5e1' }} />
				<button type="submit" disabled={!text.trim() || send.isLoading} className="rounded-full font-extrabold" style={{ minWidth: 84, padding: '0 20px', background: NAVY, color: '#fff', opacity: text.trim() ? 1 : 0.5 }}>Send</button>
			</form>
		</div>
	);
}

/** Drawing screen 14: every conversation with a company about a home, in one place, next to the viewing and offer it belongs to. */
export default function Messages() {
	const { data, isLoading, isError, refetch } = useMyConversations();
	const offers = useGetMyOffers(1, 50);
	const viewings = useGetMyInspectionSchedules();
	const [search, setSearch] = useSearchParams();
	const threads = useMemo(() => data?.data?.threads || [], [data]);
	const openId = search.get('thread') || threads[0]?.id;
	const open = threads.find((t) => t.id === openId);
	const offer = (offers.data?.data?.payload || offers.data?.data?.offers || []).find((o) => (o.propertyId || o.property?.id) === open?.propertyId);
	const viewing = (viewings.data?.data?.payload || []).find((v) => (v.propertyId || v.property?.id) === open?.propertyId && ['PENDING', 'RESCHEDULED', 'CONFIRMED'].includes(v.status));

	let body;
	if (isLoading) body = <PageSkeleton title="Loading your messages" body="cards" />;
	else if (isError) body = <ClienttErrorPage message="We could not load your messages." onRetry={refetch} onBack={() => window.history.back()} />;
	else if (threads.length === 0)
		body = <EmptyState variant="chat" title="No conversations yet" text="Ask a company about a home and the chat will be kept here, next to your viewings and offers." actionLabel="Browse homes" to="/realestate/listings" />;
	else
		body = (
			<div data-testid="messages">
				<div className="text-24 font-extrabold">Messages</div>
				<div className="text-14 mb-12" style={{ color: '#64748b' }}>Every conversation with a company about a home.</div>
				<div className="grid gap-12" style={{ gridTemplateColumns: 'minmax(220px, 280px) 1fr', height: 'calc(100vh - 250px)', minHeight: 480 }}>
					<div data-testid="thread-list" style={{ overflowY: 'auto', minHeight: 0 }}>
						{threads.map((t) => (
							<button key={t.id} type="button" onClick={() => setSearch({ thread: t.id }, { replace: true })} data-testid="thread-row" className="block w-full text-left rounded-xl p-12 mb-6" style={{ background: t.id === openId ? '#fff7ed' : '#fff', border: `1px solid ${t.id === openId ? '#fb923c' : '#e2e8f0'}` }}>
								<div className="flex items-center gap-6">
									<span className="flex-1 text-14 font-extrabold truncate" style={{ color: NAVY }}>{t.propertyTitle || 'A home'}</span>
									{t.unread && <span aria-label="New reply" style={{ width: 10, height: 10, borderRadius: 999, background: '#f97316' }} />}
								</div>
								<div className="text-12 truncate" style={{ color: '#64748b' }}>{t.companyName} · {t.lastMessage ? `${t.lastMessage.from === 'BUYER' ? 'you: ' : ''}"${t.lastMessage.text}"` : ''}</div>
							</button>
						))}
					</div>
					{open && (
						<div style={{ minHeight: 0 }}>
							<Thread key={open.id} thread={open} offer={offer} viewing={viewing} />
						</div>
					)}
				</div>
			</div>
		);

	return <EstatesShell left={<JourneyNav active="Messages" />}>{body}</EstatesShell>;
}
