import EmptyState from 'app/shared-components/empty/EmptyState';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
	useCancelInspectionSchedule,
	useGetMyInspectionSchedules,
	useRescheduleInspection,
	useViewingAvailability
} from 'app/configs/data/server-calls/auth/userapp/a_estates/useInspectionScheduleRepo';
import PageSkeleton from 'app/shared-components/loading/PageSkeleton';
import { useOpenViewingTimes } from 'app/configs/data/server-calls/auth/userapp/a_estates/useViewingRepo';
import EstatesShell from '../EstatesShell';
import EstatesMap from '../EstatesMap';
import { ActionButton, fieldStyle } from '../home/SidePanel';
import { SLOTS, dayOf, nextDays, pretty } from '../home/ViewingPanel';
import ClienttErrorPage from '../../../components/ClienttErrorPage';
import JourneyNav from './JourneyNav';
import EstateViewings from '../viewing/EstateViewings';
import OpenTimePicker from '../viewing/OpenTimePicker';
import StepPills from './StepPills';

const STEPS = ['Requested', 'Confirmed', 'Visit', 'Decide'];
/** Where a viewing stands, and which filter it belongs to (drawing 9). */
const STAND = {
	PENDING: { step: 0, group: 'waiting', label: 'Requested, waiting for the company' },
	RESCHEDULED: { step: 0, group: 'waiting', label: 'New time requested, waiting for the company' },
	CONFIRMED: { step: 1, group: 'confirmed', label: 'Confirmed' },
	COMPLETED: { step: 3, group: 'done', label: 'Visited' },
	CANCELLED: { step: 0, group: 'done', label: 'Cancelled' }
};
const FILTERS = [['all', 'All'], ['confirmed', 'Confirmed'], ['waiting', 'Waiting'], ['done', 'Done']];
const OPEN = ['PENDING', 'RESCHEDULED', 'CONFIRMED'];
const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16, marginBottom: 12 };
const ghost = { border: '1px solid #cbd5e1', color: '#0f2a4a' };
const partOfDay = (slot) => {
	const start = String(slot).split('-')[0]; // only the start of "11:00 AM - 12:00 PM" decides
	const h = (parseInt(start, 10) % 12) + (/PM/i.test(start) ? 12 : 0);
	if (h < 12) return 'morning';
	return h < 17 ? 'afternoon' : 'evening';
};
const directions = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`;

/** Pick another day and a free hour; the company confirms it again. */
function RescheduleForm({ viewing, onDone }) {
	const reschedule = useRescheduleInspection();
	const days = useMemo(nextDays, []);
	const [day, setDay] = useState('');
	const [slot, setSlot] = useState('');
	const taken = useViewingAvailability(viewing.propertyId, day).data?.data?.taken || [];
	// when the company set viewing hours for this home, only those times can be asked for
	const calendar = useOpenViewingTimes('property', viewing.propertyId).data?.data;
	const [pick, setPick] = useState(null);
	const free = SLOTS.filter((s) => !taken.includes(s.value) && (day !== days[0].iso || s.hour > new Date().getHours()));

	if (calendar?.hasCalendar) {
		return (
			<div className="mt-12" data-testid="reschedule-form">
				<OpenTimePicker days={calendar.days} value={pick} onChange={setPick} />
				<ActionButton pending={reschedule.isLoading} disabled={!pick} onClick={() => reschedule.mutate({ scheduleId: viewing.id, formData: { newDate: pick.date, newTimeSlot: pick.label } }, { onSuccess: onDone })}>
					Ask for this time
				</ActionButton>
			</div>
		);
	}

	return (
		<div className="mt-12" data-testid="reschedule-form">
			<div className="flex flex-wrap gap-8">
				<select aria-label="New day" value={day} onChange={(e) => { setDay(e.target.value); setSlot(''); }} style={{ ...fieldStyle, marginTop: 0, width: 'auto' }}>
					<option value="">Choose a day</option>
					{days.map((d) => (
						<option key={d.iso} value={d.iso}>{d.label}</option>
					))}
				</select>
				<select aria-label="New hour" value={slot} onChange={(e) => setSlot(e.target.value)} disabled={!day} style={{ ...fieldStyle, marginTop: 0, width: 'auto' }}>
					<option value="">Choose an hour</option>
					{free.map((s) => (
						<option key={s.value} value={s.value}>{s.start}</option>
					))}
				</select>
				<div style={{ width: 160 }}>
					<ActionButton compact pending={reschedule.isLoading} disabled={!day || !slot} onClick={() => reschedule.mutate({ scheduleId: viewing.id, formData: { newDate: day, newTimeSlot: slot } }, { onSuccess: onDone })}>
						Ask for this time
					</ActionButton>
				</div>
			</div>
		</div>
	);
}

const isPast = (v) => OPEN.includes(v.status) && dayOf(v.scheduledDate) < nextDays()[0].iso;
const standOf = (v) => (isPast(v) ? { step: 0, group: 'done', label: 'The day has passed' } : STAND[v.status] || STAND.PENDING);

function ViewingCard({ viewing, n }) {
	const stand = standOf(viewing);
	const cancel = useCancelInspectionSchedule();
	const [moving, setMoving] = useState(false);
	const home = viewing.property;
	const image = home?.listingImages?.[0]?.url;
	const open = OPEN.includes(viewing.status) && !isPast(viewing);

	return (
		<div style={card} data-testid="viewing-card">
			<div className="flex gap-12">
				<div className="flex items-center justify-center rounded-full text-13 font-bold" style={{ width: 28, height: 28, background: '#0f2a4a', color: '#fff', flex: 'none' }}>{n}</div>
				{image && <img src={image} alt="" style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 12, flex: 'none' }} />}
				<div className="flex-1 min-w-0">
					<div className="text-16 font-extrabold" style={{ color: '#0f2a4a' }}>{home?.title}</div>
					<div className="text-14" style={{ color: '#64748b' }}>
						{pretty(dayOf(viewing.scheduledDate))} · {viewing.scheduledTimeSlot} · {stand.label}
					</div>
					{viewing.status === 'CONFIRMED' && <div className="text-13 font-bold" style={{ color: '#047857' }}>The exact location is now on the map</div>}
				</div>
			</div>
			<StepPills steps={STEPS} step={stand.step} dead={stand.group === 'done' && stand.step === 0} />
			<div className="flex flex-wrap gap-8 mt-12">
				{viewing.status === 'CONFIRMED' && (
					<a href={directions(home)} target="_blank" rel="noreferrer" className="rounded-full px-16 py-8 text-14 font-bold" style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', color: '#fff', textDecoration: 'none' }}>
						Open directions
					</a>
				)}
				{viewing.status === 'COMPLETED' && home?.slug && (
					<Link to={`/realestate/listings/${home.slug}/view`} className="rounded-full px-16 py-8 text-14 font-bold" style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', color: '#fff', textDecoration: 'none' }}>
						Decide: make an offer
					</Link>
				)}
				{home?.slug && <Link to={`/realestate/listings/${home.slug}/view`} className="rounded-full px-16 py-8 text-14 font-bold" style={{ ...ghost, textDecoration: 'none' }}>View home</Link>}
				{open && <button type="button" onClick={() => setMoving(!moving)} className="rounded-full px-16 py-8 text-14 font-bold" style={ghost}>Reschedule</button>}
				{open && (
					<button type="button" disabled={cancel.isLoading} onClick={() => cancel.mutate({ scheduleId: viewing.id, reason: 'Cancelled by the buyer' })} className="rounded-full px-16 py-8 text-14 font-bold" style={{ border: '1px solid #cbd5e1', color: '#64748b' }}>
						{cancel.isLoading ? 'Cancelling' : 'Cancel'}
					</button>
				)}
			</div>
			{moving && <RescheduleForm viewing={viewing} onDone={() => setMoving(false)} />}
		</div>
	);
}

/** Drawing screen 9: the next viewing up front, every viewing with its steps, and a numbered map. */
export default function MyViewings() {
	const { data, isLoading, isError, refetch } = useGetMyInspectionSchedules();
	const [filter, setFilter] = useState('all');
	const viewings = useMemo(() => [...(data?.data?.payload || [])].sort((a, b) => dayOf(a.scheduledDate).localeCompare(dayOf(b.scheduledDate)) || Number(b.status === 'CONFIRMED') - Number(a.status === 'CONFIRMED')), [data]);
	const next = viewings.find((v) => OPEN.includes(v.status) && !isPast(v));
	const shown = viewings.filter((v) => filter === 'all' || standOf(v).group === filter);
	const items = shown.map((v) => ({ id: v.id, lat: Number(v.property?.latitude), lng: Number(v.property?.longitude), name: v.property?.title }));

	let body;
	if (isLoading) body = <PageSkeleton title="Loading your viewings" body="list" />;
	else if (isError) body = <ClienttErrorPage message="We could not load your viewings." onRetry={refetch} onBack={() => window.history.back()} />;
	else
		body = (
			<div data-testid="my-viewings">
				<div className="text-24 font-extrabold">My viewings</div>
				<div className="text-14 mb-12" style={{ color: '#64748b' }}>Every viewing with its next step. The exact location opens once the company confirms.</div>
				<EstateViewings />
				{next && (
					<div style={{ ...card, background: 'linear-gradient(135deg,#eff6ff,#dbeafe)', borderColor: '#93c5fd' }} data-testid="next-up">
						<div className="text-13 font-bold" style={{ color: '#1d4ed8' }}>Next up</div>
						<div className="text-24 font-extrabold" style={{ color: '#0f2a4a' }}>Viewing on {pretty(dayOf(next.scheduledDate))}, {partOfDay(next.scheduledTimeSlot)}</div>
						<div className="text-14" style={{ color: '#64748b' }}>{next.property?.title} · {next.scheduledTimeSlot} · {standOf(next).label}</div>
						{next.status === 'CONFIRMED' && (
							<a href={directions(next.property)} target="_blank" rel="noreferrer" className="inline-block rounded-full px-16 py-8 text-14 font-bold mt-8" style={{ background: '#0f2a4a', color: '#fff', textDecoration: 'none' }}>Open directions</a>
						)}
					</div>
				)}
				<div className="flex flex-wrap gap-8 mb-12">
					{FILTERS.map(([key, label]) => (
						<button key={key} type="button" onClick={() => setFilter(key)} className="rounded-full px-14 py-6 text-13 font-bold" style={{ background: filter === key ? '#0f2a4a' : '#fff', color: filter === key ? '#fff' : '#0f2a4a', border: '1px solid #cbd5e1' }}>{label}</button>
					))}
				</div>
				{shown.length === 0 && <EmptyState variant="viewing" title="No viewings here yet" text="Pick a home you like and ask to see it. The company confirms the day." actionLabel="Browse estates" to="/realestate/estates" />}
				{shown.map((v, i) => <ViewingCard key={v.id} viewing={v} n={i + 1} />)}
			</div>
		);

	return <EstatesShell left={<JourneyNav active="Viewings" />} right={<EstatesMap items={items} />}>{body}</EstatesShell>;
}
