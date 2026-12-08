/**
 * reg-166 (founder, 8 Dec): a paid stay can be cancelled only while check-in is MORE than 2 Lagos calendar days away. The server enforces the same
 * rule (bookings-reservations-service util/booking-cancel-window.ts); this only decides what the screen shows. Counted in Lagos time, not the
 * viewer's, so the button and the server never disagree near midnight.
 */
export const CANCEL_WINDOW_CALENDAR_DAYS = 2;

const lagosDay = (d) => {
	const [y, m, day] = new Date(d).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }).split('-').map(Number);

	return Date.UTC(y, m - 1, day) / 86400000;
};

export const lagosDaysToCheckIn = (startDate, now = new Date()) => lagosDay(startDate) - lagosDay(now);

export const canCancelStay = (startDate, now = new Date()) => !!startDate && lagosDaysToCheckIn(startDate, now) > CANCEL_WINDOW_CALENDAR_DAYS;
