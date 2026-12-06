import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import { useCreateInspectionSchedule, useViewingAvailability } from 'app/configs/data/server-calls/auth/userapp/a_estates/useInspectionScheduleRepo';
import SidePanel, { chipStyle, fieldStyle, primaryButton } from './SidePanel';

const FIRST_HOUR = 9;
const LAST_HOUR = 16; // the last viewing starts at 4 PM
const hour12 = (h) => `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? 'AM' : 'PM'}`;
/** One-hour viewing slots, labelled the way the company's calendar stores them, e.g. "10:00 AM - 11:00 AM". */
const SLOTS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => {
	const h = FIRST_HOUR + i;
	return { hour: h, start: hour12(h), value: `${hour12(h)} - ${hour12(h + 1)}` };
});

/** Today and the next thirteen days as { iso, label } (local dates, so a Lagos evening is never "tomorrow" in UTC). */
function nextDays() {
	return Array.from({ length: 14 }, (_, i) => {
		const d = new Date();
		d.setDate(d.getDate() + i);
		const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
		return { iso, label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) };
	});
}

/** Drawing screen 8, left panel: pick a day, pick a free hour, leave a phone number, request the viewing. */
export default function ViewingPanel({ open, onClose, listing, fixedPrice }) {
	const user = useSelector(selectUser);
	const create = useCreateInspectionSchedule();
	const days = useMemo(nextDays, []);
	const [day, setDay] = useState('');
	const [slot, setSlot] = useState('');
	const [phone, setPhone] = useState('');
	const [notes, setNotes] = useState('');
	const taken = useViewingAvailability(listing.id, day).data?.data?.taken || [];
	const today = days[0].iso;
	const freeSlots = SLOTS.filter((s) => day !== today || s.hour > new Date().getHours()); // a time already past today is not offered
	const ready = day && slot && !taken.includes(slot) && phone.trim().length >= 7;

	const submit = () =>
		create.mutate(
			{ propertyId: listing.id, scheduledDate: day, scheduledTimeSlot: slot, userName: user?.name, userEmail: user?.email, userPhone: phone, ...(notes ? { userMessage: notes } : {}) },
			{ onSuccess: onClose }
		);

	return (
		<SidePanel open={open} onClose={onClose} title={fixedPrice ? '📅 Book an inspection' : '📅 Book a viewing'}>
			<div className="text-13 font-bold mb-8">Pick a day</div>
			<div className="flex flex-wrap gap-8" data-testid="viewing-days">
				{days.map((d) => (
					<button key={d.iso} type="button" onClick={() => { setDay(d.iso); setSlot(''); }} style={chipStyle(day === d.iso)}>
						{d.label}
					</button>
				))}
			</div>
			{day && (
				<>
					<div className="text-13 font-bold mt-16 mb-8">Pick a time</div>
					<div className="flex flex-wrap gap-8" data-testid="viewing-times">
						{freeSlots.map((s) => (
							<button key={s.value} type="button" disabled={taken.includes(s.value)} onClick={() => setSlot(s.value)} style={{ ...chipStyle(slot === s.value), opacity: taken.includes(s.value) ? 0.4 : 1 }}>
								{s.start}
							</button>
						))}
					</div>
					{taken.length > 0 && (
						<div className="text-12 mt-6" style={{ color: '#64748b' }}>
							Greyed times are already booked.
						</div>
					)}
				</>
			)}
			<input aria-label="Contact phone" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
			<textarea aria-label="Notes" placeholder="Anything the agent should know? (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} style={fieldStyle} />
			<button type="button" disabled={!ready || create.isLoading} onClick={submit} style={{ ...primaryButton(!ready || create.isLoading) }}>
				{create.isLoading ? 'Sending...' : 'Request this viewing'}
			</button>
		</SidePanel>
	);
}
