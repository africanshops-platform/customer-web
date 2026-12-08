/** reg-174: a small .ics calendar file for a stay (no account needed). Check-in and check-out are all-day events' start and end dates. */
const ymd = (iso) => {
	const [y, m, d] = new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }).split('-');

	return `${y}${m}${d}`;
};
const esc = (t) => String(t ?? '').split('\\').join('\\\\').split(';').join('\\;').split(',').join('\\,').split('\n').join('\\n');

export function stayIcs({ id, title, startDate, endDate, address }) {
	return [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//AfricanShops//Stay//EN',
		'BEGIN:VEVENT',
		`UID:${esc(id)}@africanshops.org`,
		`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
		`DTSTART;VALUE=DATE:${ymd(startDate)}`,
		`DTEND;VALUE=DATE:${ymd(endDate)}`,
		`SUMMARY:${esc(`Your stay: ${title || 'AfricanShops stay'}`)}`,
		address ? `LOCATION:${esc(address)}` : null,
		'END:VEVENT',
		'END:VCALENDAR'
	].filter(Boolean).join('\r\n');
}

/** Nights between two dates in Lagos calendar days (at least 1). */
export function stayNights(startDate, endDate) {
	const day = (d) => {
		const [y, m, dd] = new Date(d).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }).split('-').map(Number);

		return Date.UTC(y, m - 1, dd) / 86400000;
	};

	return Math.max(1, day(endDate) - day(startDate));
}

/** How the stay was paid, from the payment reference the server kept (BKW- is the wallet, BK- is card). */
export const paidFromWallet = (reservation) => String(reservation?.paymentResult?.reference ?? '').startsWith('BKW-');
