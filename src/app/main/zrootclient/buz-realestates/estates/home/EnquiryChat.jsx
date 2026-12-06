import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { setSessionRedirectUrl } from '@fuse/core/FuseAuthorization/sessionRedirectUrl';
import { selectUser, selectIsUserGuest } from 'src/app/auth/user/store/userSlice';
import { useMyEnquiry, useSendEnquiry } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEnquiryRepo';

const QUICK = ['Is this home still available?', 'Can I see it this weekend?', 'What are the payment terms?'];
const NAVY = '#0f2a4a';
const time = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const dock = { position: 'fixed', bottom: 0, right: 24, width: 340, zIndex: 1300, background: '#fff', borderRadius: '14px 14px 0 0', boxShadow: '0 -4px 24px rgba(15,42,74,.18)', border: '1px solid #e2e8f0', borderBottom: 0 };

/**
 * The buyer's chat with the company that listed a home. Behaves like the LinkedIn message box: always docked to the
 * bottom edge as a slim bar, opens upward when the buyer wants to engage, folds back down without losing the thread.
 * `open` is held by the page so the "Chat with the agent" button can pop it up.
 */
export default function EnquiryChat({ propertyId, company, open, onOpenChange }) {
	const user = useSelector(selectUser);
	const guest = useSelector(selectIsUserGuest);
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const [text, setText] = useState('');
	const endRef = useRef(null);
	const thread = useMyEnquiry(propertyId, !guest, open);
	const send = useSendEnquiry(propertyId);
	const messages = thread.data?.data?.messages || [];
	const name = company?.shopname || 'The listing agent';

	useEffect(() => {
		if (open) endRef.current?.scrollIntoView({ block: 'end' });
	}, [open, messages.length]);

	const submit = (value = text) => {
		const body = value.trim();
		if (!body) return;
		send.mutate({ text: body, name: user?.name }, { onSuccess: () => setText('') });
	};

	const signIn = () => {
		setSessionRedirectUrl(pathname);
		navigate('/sign-in');
	};

	return (
		<div style={dock} data-testid="enquiry-chat">
			<button type="button" onClick={() => onOpenChange(!open)} aria-expanded={open} className="flex w-full items-center gap-10 px-14 py-10 text-left" style={{ background: open ? NAVY : '#fff', color: open ? '#fff' : NAVY, borderRadius: '14px 14px 0 0' }}>
				<span className="flex items-center justify-center rounded-full font-extrabold" style={{ width: 32, height: 32, background: '#fb923c', color: '#fff' }}>
					{name.charAt(0)}
				</span>
				<span className="flex-1" style={{ minWidth: 0 }}>
					<span className="block text-15 font-extrabold truncate">{open ? name : 'Chat with the agent'}</span>
					<span className="block text-12" style={{ opacity: 0.75 }}>
						{open ? 'Verified company · usually replies within a day' : name}
					</span>
				</span>
				<span className="text-18" aria-hidden>
					{open ? '⌄' : '⌃'}
				</span>
			</button>

			{open && (
				<div className="flex flex-col" style={{ height: 380 }}>
					<div className="flex-1 overflow-auto p-14" style={{ background: '#f8fafc' }}>
						<Bubble mine={false}>Hello! Ask me anything about this home. I will reply here.</Bubble>
						{messages.map((m) => (
							<Bubble key={`${m.at}-${m.text}`} mine={m.from === 'BUYER'} at={m.at}>
								{m.text}
							</Bubble>
						))}
						{!guest && messages.length === 0 && (
							<div className="flex flex-wrap gap-6 mt-10">
								{QUICK.map((q) => (
									<button key={q} type="button" onClick={() => submit(q)} className="rounded-full px-12 py-6 text-13 font-semibold" style={{ background: '#fff7ed', color: '#c2410c', border: '1px solid #fdba74' }}>
										{q}
									</button>
								))}
							</div>
						)}
						<div ref={endRef} />
					</div>
					{guest ? (
						<div className="p-12" style={{ borderTop: '1px solid #e2e8f0' }}>
							<button type="button" onClick={signIn} className="w-full rounded-full py-10 font-extrabold" style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', color: '#fff' }}>
								Sign in to chat
							</button>
						</div>
					) : (
						<form
							className="flex gap-8 p-10"
							style={{ borderTop: '1px solid #e2e8f0' }}
							onSubmit={(e) => {
								e.preventDefault();
								submit();
							}}
						>
							<input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a message" className="flex-1 rounded-full px-14 py-8 text-14" style={{ border: '1px solid #e2e8f0' }} />
							<button type="submit" disabled={!text.trim() || send.isLoading} className="rounded-full px-16 font-extrabold" style={{ background: NAVY, color: '#fff', opacity: text.trim() ? 1 : 0.5 }}>
								Send
							</button>
						</form>
					)}
				</div>
			)}
		</div>
	);
}

function Bubble({ mine, at, children }) {
	return (
		<div className={`flex mb-8 ${mine ? 'justify-end' : 'justify-start'}`}>
			<div className="rounded-2xl px-12 py-8 text-14" style={{ maxWidth: '82%', background: mine ? NAVY : '#fff', color: mine ? '#fff' : '#1e293b', border: mine ? 0 : '1px solid #e2e8f0' }}>
				{children}
				{at && (
					<div className="text-11 mt-2" style={{ opacity: 0.6, textAlign: 'right' }}>
						{time(at)}
					</div>
				)}
			</div>
		</div>
	);
}
