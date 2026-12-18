import { useState } from 'react';
import { chipStyle } from '../home/SidePanel';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const pad = (n) => String(n).padStart(2, '0');
const at = (iso) => new Date(`${iso}T12:00:00`);
export const shortDay = (iso) => at(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** The cells of one month, Monday first: null for the blanks before the 1st. `month` is 'YYYY-MM'. */
export function monthCells(month) {
	const [year, m] = month.split('-').map(Number);
	const lead = (new Date(year, m - 1, 1).getDay() + 6) % 7;
	const length = new Date(year, m, 0).getDate();
	return [...Array(lead).fill(null), ...Array.from({ length }, (_, i) => `${month}-${pad(i + 1)}`)];
}

/**
 * reg-250: a month of the days the company opens, the times of the chosen day (full ones struck out) and any open tour.
 * `days` is what the server sends; `value` is { date, time, label } or null.
 */
export default function OpenTimePicker({ days, value, onChange }) {
	const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
	const [month, setMonth] = useState(value?.date.slice(0, 7) || months[0]);
	const [date, setDate] = useState(value?.date || '');
	const shownMonth = months.includes(month) ? month : months[0];
	const byDate = new Map(days.map((d) => [d.date, d]));
	const slots = byDate.get(date)?.slots.filter((s) => !s.tour) || [];
	const tours = days.flatMap((d) => d.slots.filter((s) => s.tour).map((s) => ({ ...s, date: d.date })));
	const chosen = (d, s) => value?.date === d && value?.time === s.time;
	const index = months.indexOf(shownMonth);

	if (!days.length) return <div className="text-14" style={{ color: '#64748b' }}>No open times in the next two months. Please check back later.</div>;

	return (
		<div data-testid="open-time-picker">
			<div className="flex items-center justify-between mb-8">
				<button type="button" aria-label="Previous month" disabled={index <= 0} onClick={() => setMonth(months[index - 1])} style={{ opacity: index <= 0 ? 0.3 : 1 }}>‹</button>
				<div className="text-15 font-extrabold">{at(`${shownMonth}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</div>
				<button type="button" aria-label="Next month" disabled={index >= months.length - 1} onClick={() => setMonth(months[index + 1])} style={{ opacity: index >= months.length - 1 ? 0.3 : 1 }}>›</button>
			</div>
			<div className="grid text-center" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
				{WEEKDAYS.map((w, i) => (
					// eslint-disable-next-line react/no-array-index-key
					<div key={`${w}${i}`} className="text-12" style={{ color: '#94a3b8' }}>{w}</div>
				))}
				{monthCells(shownMonth).map((iso, i) => {
					// eslint-disable-next-line react/no-array-index-key
					if (!iso) return <div key={`blank${i}`} />;
					const open = byDate.has(iso);
					let tone = { background: 'transparent', color: '#cbd5e1' };

					if (date === iso) tone = { background: '#f97316', color: '#fff' };
					else if (open) tone = { background: '#fff7ed', color: '#c2410c' };

					return (
						<button
							key={iso}
							type="button"
							aria-label={shortDay(iso)}
							disabled={!open}
							onClick={() => { setDate(iso); onChange(null); }}
							className="text-13 font-bold rounded-full"
							style={{ height: 36, ...tone }}
						>
							{Number(iso.slice(8))}
						</button>
					);
				})}
			</div>
			{date && slots.length > 0 && (
				<>
					<div className="text-13 font-bold mt-16 mb-8">{shortDay(date)}</div>
					<div className="flex flex-wrap gap-8" data-testid="open-times">
						{slots.map((s) => (
							<button key={s.time} type="button" disabled={s.left < 1} onClick={() => onChange({ date, time: s.time, label: s.label })} style={{ ...chipStyle(chosen(date, s)), opacity: s.left < 1 ? 0.4 : 1 }}>
								{s.time}{s.left < 1 ? ' full' : ''}
							</button>
						))}
					</div>
				</>
			)}
			{tours.length > 0 && (
				<>
					<div className="text-13 font-bold mt-16 mb-8">Or join an open tour</div>
					{tours.map((t) => (
						<button key={`${t.date} ${t.time}`} type="button" disabled={t.left < 1} onClick={() => onChange({ date: t.date, time: t.time, label: t.label })} className="block w-full text-left mb-8" style={{ ...chipStyle(chosen(t.date, t)), borderRadius: 14, opacity: t.left < 1 ? 0.4 : 1 }}>
							{shortDay(t.date)}, {t.time} · {t.left > 0 ? `${t.left} places left` : 'full'}
							{t.note ? <span className="block text-12" style={{ fontWeight: 400 }}>{t.note}</span> : null}
						</button>
					))}
				</>
			)}
		</div>
	);
}
