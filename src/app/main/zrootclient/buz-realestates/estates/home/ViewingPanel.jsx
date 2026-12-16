import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { selectIsUserGuest, selectUser } from 'src/app/auth/user/store/userSlice';
import { useCreateInspectionSchedule, useGetMyInspectionSchedules, useViewingAvailability } from 'app/configs/data/server-calls/auth/userapp/a_estates/useInspectionScheduleRepo';
import { useOpenViewingTimes } from 'app/configs/data/server-calls/auth/userapp/a_estates/useViewingRepo';
import SidePanel, { ActionButton, chipStyle, fieldStyle } from './SidePanel';
import OpenTimePicker from '../viewing/OpenTimePicker';

const FIRST_HOUR = 9;
const LAST_HOUR = 16; // the last viewing starts at 4 PM
const hour12 = (h) => `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? 'AM' : 'PM'}`;
/** One-hour viewing slots, labelled the way the company's calendar stores them, e.g. "10:00 AM - 11:00 AM". */
export const SLOTS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => {
	const h = FIRST_HOUR + i;
	return { hour: h, start: hour12(h), value: `${hour12(h)} - ${hour12(h + 1)}` };
});

/** Today and the next thirteen days as { iso, label } (local dates, so a Lagos evening is never "tomorrow" in UTC). */
export function nextDays() {
	return Array.from({ length: 14 }, (_, i) => {
		const d = new Date();
		d.setDate(d.getDate() + i);
		const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
		return { iso, label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) };
	});
}

const ACTIVE = ['PENDING', 'CONFIRMED', 'RESCHEDULED'];
export const dayOf = (v) => String(v).slice(0, 10); // the stored date is midnight UTC, so its first ten characters are the day
export const pretty = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** Drawing screen 8, left panel: pick a day, pick a free hour, leave a phone number, request the viewing. */
export default function ViewingPanel({ open, onClose, listing, fixedPrice }) {
	const user = useSelector(selectUser);
	const guest = useSelector(selectIsUserGuest);
	const create = useCreateInspectionSchedule();
	const days = useMemo(nextDays, []);
	const [day, setDay] = useState('');
	const [slot, setSlot] = useState('');
	const [phone, setPhone] = useState('');
	const [notes, setNotes] = useState('');
	const taken = useViewingAvailability(listing.id, day).data?.data?.taken || [];
	const today = days[0].iso;
	// when the company set viewing hours, only those times are offered
	const calendar = useOpenViewingTimes('property', listing.id, open).data?.data;
	const [pick, setPick] = useState(null);
	const useCalendar = Boolean(calendar?.hasCalendar);
	// the buyer's own viewings (this home and others) are marked on the calendar so a day or hour is never double-booked
	const mine = (useGetMyInspectionSchedules(!guest).data?.data?.payload || []).filter((v) => ACTIVE.includes(v.status) && dayOf(v.scheduledDate) >= today);
	const here = mine.find((v) => v.propertyId === listing.id);
	const busyDays = new Set(mine.map((v) => dayOf(v.scheduledDate)));
	const busyHours = mine.filter((v) => dayOf(v.scheduledDate) === day).map((v) => v.scheduledTimeSlot);
	const unavailable = (value) => taken.includes(value) || busyHours.includes(value);
	const freeSlots = SLOTS.filter((s) => day !== today || s.hour > new Date().getHours()); // a time already past today is not offered
	const chosen = useCalendar ? pick && { day: pick.date, slot: pick.label } : day && slot && !unavailable(slot) && { day, slot };
	const ready = !here && chosen && phone.trim().length >= 7;

	const submit = () =>
		create.mutate(
			{ propertyId: listing.id, scheduledDate: chosen.day, scheduledTimeSlot: chosen.slot, userName: user?.name, userEmail: user?.email, userPhone: phone, ...(notes ? { userMessage: notes } : {}) },
			{ onSuccess: onClose }
		);

	return (
		<SidePanel open={open} onClose={onClose} title={fixedPrice ? '📅 Book an inspection' : '📅 Book a viewing'}>
			{here && (
				<div className="rounded-xl p-12 mb-12 text-13" style={{ background: '#ecfdf5', color: '#065f46' }} data-testid="viewing-booked">
					<div className="font-bold">✓ You already have a viewing for this home</div>
					<div>
						{pretty(dayOf(here.scheduledDate))}, {here.scheduledTimeSlot} · code {here.confirmationCode} · {here.status === 'CONFIRMED' ? 'confirmed' : 'waiting for the company'}
					</div>
					<div style={{ color: '#047857' }}>Change or cancel it from My viewings.</div>
				</div>
			)}
			{useCalendar ? (
				<OpenTimePicker days={calendar.days} value={pick} onChange={setPick} />
			) : (
				<>
					<div className="text-13 font-bold mb-8">Pick a day</div>
					<div className="flex flex-wrap gap-8" data-testid="viewing-days">
						{days.map((d) => (
							<button key={d.iso} type="button" onClick={() => { setDay(d.iso); setSlot(''); }} style={chipStyle(day === d.iso)}>
								{d.label}
								{busyDays.has(d.iso) && <span title="You have a viewing this day" style={{ color: day === d.iso ? '#fff' : '#16a34a' }}> ●</span>}
							</button>
						))}
					</div>
					{busyDays.size > 0 && (
						<div className="text-12 mt-6" style={{ color: '#64748b' }}>
							<span style={{ color: '#16a34a' }}>●</span> a day you already have a viewing
						</div>
					)}
					{day && (
						<>
							<div className="text-13 font-bold mt-16 mb-8">Pick a time</div>
							<div className="flex flex-wrap gap-8" data-testid="viewing-times">
								{freeSlots.map((s) => (
									<button key={s.value} type="button" disabled={unavailable(s.value)} onClick={() => setSlot(s.value)} style={{ ...chipStyle(slot === s.value), opacity: unavailable(s.value) ? 0.4 : 1 }}>
										{s.start}
									</button>
								))}
							</div>
							{(taken.length > 0 || busyHours.length > 0) && (
								<div className="text-12 mt-6" style={{ color: '#64748b' }}>
									Greyed times are booked, or you are already viewing a home then.
								</div>
							)}
						</>
					)}
				</>
			)}
			<input aria-label="Contact phone" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
			<textarea aria-label="Notes" placeholder="Anything the agent should know? (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} style={fieldStyle} />
			<ActionButton pending={create.isLoading} disabled={!ready} onClick={submit}>
				Request this viewing
			</ActionButton>
		</SidePanel>
	);
}
