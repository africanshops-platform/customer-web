import { paidFromWallet } from './stayCalendar';

/** reg-176: the plain status of a stay for its detail page. A paid stay that has not started is "Booked", never "not fulfilled". */
export function stayState(r) {
	if (!r?.isPaid) return { label: 'Waiting for payment', tone: 'amber' };
	if (r.isTripFullfiled || r.isCheckOut) return { label: 'Stay completed', tone: 'green' };
	if (r.isCheckIn) return { label: 'Checked in', tone: 'green' };

	return { label: 'Booked and paid', tone: 'green' };
}

/** How it was paid, in words: the wallet when the payment reference says so, otherwise the processor's name tidied. */
export function paymentMethodLabel(r) {
	if (paidFromWallet(r)) return 'AfricanShops wallet';
	const m = r?.paymentdatas?.paymentMethod;
	if (!m) return 'Not specified';

	return String(m).charAt(0).toUpperCase() + String(m).slice(1).toLowerCase();
}
