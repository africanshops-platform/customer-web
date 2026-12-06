import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import { useCreateInspectionSchedule } from 'app/configs/data/server-calls/auth/userapp/a_estates/useInspectionScheduleRepo';
import SidePanel, { chipStyle, fieldStyle, primaryButton } from './SidePanel';

const PARTS = [
	{ label: 'Morning', time: '09:00' },
	{ label: 'Afternoon', time: '14:00' },
	{ label: 'Evening', time: '17:00' }
];

/** The next six days as { iso, label } (local dates, so a Lagos evening is never "tomorrow" in UTC). */
function nextDays() {
	return Array.from({ length: 6 }, (_, i) => {
		const d = new Date();
		d.setDate(d.getDate() + i + 1);
		const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
		return { iso, label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }) };
	});
}

/** Drawing screen 8, left panel: pick a day and a part of the day, leave a phone number, request the viewing. */
export default function ViewingPanel({ open, onClose, listing, fixedPrice }) {
	const user = useSelector(selectUser);
	const create = useCreateInspectionSchedule();
	const days = useMemo(nextDays, []);
	const [day, setDay] = useState('');
	const [part, setPart] = useState(PARTS[0]);
	const [phone, setPhone] = useState('');
	const [notes, setNotes] = useState('');
	const ready = day && phone.trim().length >= 7;

	const submit = () =>
		create.mutate(
			{ propertyId: listing.id, scheduledDate: day, scheduledTimeSlot: part.time, userName: user?.name, userEmail: user?.email, userPhone: phone, notes },
			{ onSuccess: onClose }
		);

	return (
		<SidePanel open={open} onClose={onClose} title={fixedPrice ? '📅 Book an inspection' : '📅 Book a viewing'}>
			<div className="flex flex-wrap gap-8" data-testid="viewing-days">
				{days.map((d) => (
					<button key={d.iso} type="button" onClick={() => setDay(d.iso)} style={chipStyle(day === d.iso)}>
						{d.label}
					</button>
				))}
			</div>
			<div className="flex gap-8 mt-12">
				{PARTS.map((p) => (
					<button key={p.label} type="button" onClick={() => setPart(p)} style={chipStyle(part.label === p.label)}>
						{p.label}
					</button>
				))}
			</div>
			<input aria-label="Contact phone" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
			<textarea aria-label="Notes" placeholder="Anything the agent should know? (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} style={fieldStyle} />
			<button type="button" disabled={!ready || create.isLoading} onClick={submit} style={{ ...primaryButton(!ready || create.isLoading) }}>
				{create.isLoading ? 'Sending...' : 'Request this viewing'}
			</button>
		</SidePanel>
	);
}
