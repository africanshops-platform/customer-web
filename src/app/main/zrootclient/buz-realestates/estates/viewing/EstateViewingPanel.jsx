import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setSessionRedirectUrl } from '@fuse/core/FuseAuthorization/sessionRedirectUrl';
import { selectUser, selectIsUserGuest } from 'src/app/auth/user/store/userSlice';
import {
	useBookEstateViewing,
	useCancelEstateViewing,
	useMyEstateViewings,
	useOpenViewingTimes
} from 'app/configs/data/server-calls/auth/userapp/a_estates/useViewingRepo';
import SidePanel, { ActionButton, fieldStyle } from '../home/SidePanel';
import OpenTimePicker, { shortDay } from './OpenTimePicker';

const LIVE = ['PENDING', 'CONFIRMED'];

/** reg-250: "Book a viewing" on an estate. Shows nothing unless the company set a calendar. */
export default function EstateViewingPanel({ estate }) {
	const navigate = useNavigate();
	const user = useSelector(selectUser);
	const guest = useSelector(selectIsUserGuest);
	const [open, setOpen] = useState(false);
	const [pick, setPick] = useState(null);
	const [phone, setPhone] = useState('');
	const [note, setNote] = useState('');
	const times = useOpenViewingTimes('estate', estate.id);
	const mine = useMyEstateViewings(!guest);
	const book = useBookEstateViewing();
	const cancel = useCancelEstateViewing();

	if (!times.data?.data?.hasCalendar) return null;

	const today = new Date().toISOString().slice(0, 10);
	const booked = (mine.data?.data?.viewings || []).find((v) => v.estateId === estate.id && LIVE.includes(v.status) && v.date >= today);

	const start = () => {
		if (guest) {
			setSessionRedirectUrl(`/realestate/estates/${estate.slug}`);
			navigate('/sign-in');
			return;
		}
		setOpen(true);
	};

	const submit = () =>
		book.mutate(
			{ estateId: estate.id, date: pick.date, time: pick.time, name: user?.name || 'Interested buyer', phone, ...(user?.email ? { email: user.email } : {}), ...(note ? { note } : {}) },
			{ onSuccess: () => { setOpen(false); setPick(null); }, onError: () => setPick(null) }
		);

	return (
		<>
			<button type="button" onClick={start} className="rounded-full px-16 py-8 text-14 font-bold" style={{ background: '#fff', color: '#0f2a4a' }} data-testid="estate-book-viewing">
				📅 {booked ? 'My viewing' : 'Book a viewing'}
			</button>
			<SidePanel open={open} onClose={() => setOpen(false)} title="📅 Book a viewing">
				{booked ? (
					<div className="rounded-xl p-14 text-14" style={{ background: '#ecfdf5', color: '#065f46' }} data-testid="estate-viewing-booked">
						<div className="font-bold">✓ {shortDay(booked.date)}, {booked.time}{booked.tour ? ' · open tour' : ''}</div>
						<div>{booked.status === 'CONFIRMED' ? 'The company has confirmed it.' : 'Waiting for the company to confirm.'}</div>
						<button type="button" disabled={cancel.isLoading} onClick={() => cancel.mutate(booked.id)} className="rounded-full px-16 py-8 mt-10 text-14 font-bold" style={{ border: '1px solid #cbd5e1', color: '#64748b', background: '#fff' }}>
							{cancel.isLoading ? 'Cancelling' : 'Cancel this viewing'}
						</button>
					</div>
				) : (
					<>
						<OpenTimePicker days={times.data.data.days} value={pick} onChange={setPick} />
						<input aria-label="Contact phone" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
						<textarea aria-label="Notes" placeholder="Anything the company should know? (optional)" value={note} onChange={(e) => setNote(e.target.value)} rows={3} style={fieldStyle} />
						<ActionButton pending={book.isLoading} disabled={!pick || phone.trim().length < 7} onClick={submit}>
							{pick ? `Book ${pick.time}, ${shortDay(pick.date)}` : 'Choose a time'}
						</ActionButton>
					</>
				)}
			</SidePanel>
		</>
	);
}
