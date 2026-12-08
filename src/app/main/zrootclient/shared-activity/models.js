import { ngn, shortDate } from 'app/shared-components/sealed/SealedDetailDrawer';
import { formatStayDay } from 'src/app/utils/stayDates';

/** Turns each service's records into the one card the "My activity" list shows (reg-091). Pure, so it is tested. */
const money = (n) => (n === undefined || n === null || n === '' ? '' : `₦${Number(n).toLocaleString('en-NG')}`);
const short = (id) => String(id || '').slice(-8).toUpperCase();
const dayList = (...parts) => parts.filter(Boolean).join(' · ');

/** How many steps are behind us: the last true flag wins, so a missed earlier flag never reads as "not yet". */
export const stepsDone = (flags) => flags.lastIndexOf(true) + 1;

export const isDead = (o) => {
	const s = o?.status?.toLowerCase();
	return o?.isCancelled === true || o?.kitchenStage === 'DECLINED' || s === 'cancelled' || s === 'refunded' || s === 'failed';
};

function progress(steps, flags) {
	const done = stepsDone(flags);
	return { steps, done, state: done ? steps[done - 1] : 'Waiting', tone: done === steps.length ? 'green' : done > 1 ? 'blue' : 'amber' };
}

export function goodsCard(o) {
	const items = o.orderItems || [];
	const base = {
		key: o.id,
		icon: '🛍️',
		image: items[0]?.image,
		title: items[0]?.name ? `${items[0].name}${items.length > 1 ? ` and ${items.length - 1} more` : ''}` : 'Goods order',
		sub: dayList(`Order ${o.refOrderId || o.paymentResult?.reference || short(o.id)}`, shortDate(o.createdAt)),
		price: money(o.totalPrice)
	};
	if (isDead(o)) return { ...base, group: 'cancelled', state: 'Cancelled', tone: 'grey', to: `/marketplace/user/orders/${o.id}/view-order` };
	if (!o.isPaid) return { ...base, group: 'unpaid', state: 'Not paid', tone: 'amber', to: '/marketplace/review-cart', action: 'Complete payment' };
	return {
		...base,
		...progress(['Paid', 'Packed', 'On the way', 'Delivered'], [true, !!o.isPacked, !!o.isShipped, !!o.isDelivered]),
		group: 'open',
		to: `/marketplace/user/orders/${o.id}/view-order`,
		help: { type: 'GOODS', id: o.id, items: items.map((i) => ({ id: i.id, name: i.name })) }
	};
}

export function sealedGoodsCard(row) {
	const it = row.sealedOrderItem || {};
	return {
		key: row.id,
		icon: '🛍️',
		image: it.image,
		title: it.name || 'Order item',
		sub: dayList(`${it.quantity} × ${money(it.price)}`, shortDate(row.cashesOutAndSealedAt)),
		price: money(Number(it.price || 0) * Number(it.quantity || 1)),
		group: 'done',
		state: it.isCanceled ? 'Cancelled' : it.isReturned ? 'Returned' : 'Completed',
		tone: it.isCanceled || it.isReturned ? 'grey' : 'green',
		sealed: row
	};
}

export function sealedGoodsDetail(row) {
	const it = row.sealedOrderItem || {};
	const total = Number(it.price || 0) * Number(it.quantity || 1);
	return {
		title: it.name || 'Order item',
		subtitle: it.orderId ? `Order ${short(it.orderId)}` : undefined,
		image: it.image,
		headline: { label: 'You paid', value: ngn(total) },
		timeline: [
			{ label: 'Ordered', date: shortDate(it.createdAt) },
			{ label: 'Delivered and settled', date: shortDate(row.cashesOutAndSealedAt) }
		],
		sections: [
			{
				title: 'Item',
				rows: [
					{ label: 'Quantity', value: it.quantity },
					{ label: 'Unit price', value: ngn(it.price) },
					{ label: 'Item total', value: ngn(total), strong: true }
				]
			},
			{ title: 'Status', rows: [{ label: 'Outcome', value: it.isCanceled ? 'Cancelled' : it.isReturned ? 'Returned' : 'Delivered' }] }
		],
		help: { type: 'GOODS', id: it.orderId, items: [{ id: row.id, name: it.name }] },
		note: 'A finished order: delivered and settled. This record is read-only.'
	};
}

export function foodCard(o, finished = false) {
	const items = o.foodOrderItems || o.foodCartItems || [];
	const to = `/foodmarts/user/food-orders/${o.id}/view`;
	const base = {
		key: o.id,
		icon: '🍲',
		image: items[0]?.image,
		title: o.foodMart?.title || o.rcsVendor?.title || items[0]?.name || 'Food order',
		sub: dayList(`Order ${o.paymentResult?.reference || short(o.id)}`, items.length ? `${items.length} item${items.length > 1 ? 's' : ''}` : '', shortDate(o.createdAt)),
		price: money(o.totalPrice ?? o.grandTotal),
		to
	};
	const help = { type: 'FOOD', id: o.id, items: items.map((i) => ({ id: i.id, name: i.name })) };
	if (finished) return { ...base, group: 'done', state: 'Completed', tone: 'green', help };
	if (isDead(o)) return { ...base, group: 'cancelled', state: o.kitchenStage === 'DECLINED' ? 'Declined' : 'Cancelled', tone: 'grey' };
	if (!o.isPaid) return { ...base, group: 'unpaid', state: 'Not paid', tone: 'amber', to: '/foodmarts/review-food-cart', action: 'Complete payment' };
	const cooking = o.isPacked || o.kitchenStage === 'IN_PREPARATION' || o.kitchenStage === 'GONE_TO_MARKET';
	return { ...base, ...progress(['Paid', 'Preparing', 'On the way', 'Delivered'], [true, !!cooking, !!o.isShipped, !!o.isDelivered]), group: 'open', help };
}

export function stayCard(r) {
	const base = {
		key: r.id,
		icon: '🏨',
		title: r.bookingPropertyName || 'Stay',
		sub: dayList(`${formatStayDay(r.startDate)} to ${formatStayDay(r.endDate)}`, r.bookingPropertyAddress),
		price: money(r.totalPrice)
	};
	if (!r.isPaid) return { ...base, group: 'unpaid', state: 'Not paid', tone: 'amber', to: `/bookings/reservation/review/${r.id}`, action: 'Complete payment' };
	return {
		...base,
		...progress(['Paid', 'Checked in', 'Checked out'], [true, !!r.isCheckIn, !!r.isCheckOut]),
		group: 'open',
		to: `/bookings/${r.id}/reservation-detail`,
		help: { type: 'STAY', id: r.id }
	};
}

export function cancelledStayCard(row) {
	const r = row.cancelledBookedReservation || {};
	const rowId = row._id || row.id;
	return {
		key: rowId,
		icon: '🏨',
		title: r.bookingPropertyName || 'Cancelled stay',
		sub: dayList(`${formatStayDay(r.startDate)} to ${formatStayDay(r.endDate)}`, r.isPaid ? 'Was paid' : 'Was not paid'),
		price: money(r.totalPrice),
		group: 'cancelled',
		state: row.isRefundRequested ? 'Refund requested' : 'Cancelled',
		tone: row.isRefundRequested ? 'amber' : 'grey',
		refundId: r.isPaid && !row.isRefundRequested ? rowId : undefined,
		help: r.id ? { type: 'STAY', id: r.id } : undefined
	};
}

export function sealedStayCard(row) {
	const r = row.sealedBookedReservation || {};
	return {
		key: row.id || r.id,
		icon: '🏨',
		title: r.paymentdatas?.bookingName || 'Reservation',
		sub: `${shortDate(r.startDate)} to ${shortDate(r.endDate)}`,
		price: money(r.totalPrice),
		group: 'done',
		state: 'Completed',
		tone: 'green',
		sealed: row
	};
}

export function sealedStayDetail(row) {
	const r = row.sealedBookedReservation || {};
	return {
		title: r.paymentdatas?.bookingName || 'Reservation',
		help: { type: 'STAY', id: r.id },
		subtitle: `${shortDate(r.startDate)} – ${shortDate(r.endDate)}`,
		headline: { label: 'You paid', value: r.totalPrice != null ? ngn(r.totalPrice) : '' },
		timeline: [
			{ label: 'Booked and paid', date: shortDate(r.PaidAt || r.createdAt) },
			{ label: 'Checked in', date: shortDate(r.checkedInAt) },
			{ label: 'Checked out', date: shortDate(r.checkedOutAt) }
		],
		sections: [
			{
				title: 'Your stay',
				rows: [
					{ label: 'Check-in', value: shortDate(r.startDate) },
					{ label: 'Check-out', value: shortDate(r.endDate) },
					{ label: 'Address', value: r.paymentdatas?.bookingAddress }
				]
			},
			{
				title: 'Payment',
				rows: [
					{ label: 'Method', value: r.paymentdatas?.paymentMethod },
					{ label: 'Reference', value: r.paymentResult?.reference },
					{ label: 'Tax', value: r.taxPrice ? ngn(r.taxPrice) : null },
					{ label: 'Total', value: r.totalPrice != null ? ngn(r.totalPrice) : null, strong: true }
				]
			}
		],
		note: 'A finished stay. This record is read-only.'
	};
}

export function repairCard(b, shop, machine) {
	const step = { REQUESTED: 1, CONFIRMED: 2, IN_PROGRESS: 3, COMPLETED: 4 }[b.status] || 1;
	const base = {
		key: b.id,
		icon: '🔧',
		title: shop?.name || 'Repair shop',
		sub: dayList(machine?.nickname, b.serviceType, shortDate(b.requestedDate)),
		price: ''
	};
	if (b.isSealed) return { ...base, group: 'done', state: 'Completed', tone: 'green', sealed: b };
	const to = `/engineering/my-bookings/${b.id}`;
	if (b.status === 'CANCELLED') return { ...base, group: 'cancelled', state: 'Cancelled', tone: 'grey', to };
	const flags = [true, step >= 2, step >= 3, step >= 4];
	return { ...base, ...progress(['Requested', 'Confirmed', 'In progress', 'Completed'], flags), group: 'open', to, help: { type: 'REPAIR', id: b.id } };
}

export function sealedRepairDetail(b, shop, machine) {
	const job = b.repairJob || {};
	const parts = Array.isArray(job.partsUsed) ? job.partsUsed : [];
	const kobo = (v) => (typeof v === 'number' ? ngn(v / 100) : null);
	return {
		title: shop?.name || 'Repair shop',
		help: { type: 'REPAIR', id: b.originalBookingId || b.id },
		subtitle: machine?.nickname || 'Your machine',
		headline: { label: 'You paid', value: kobo(job.totalCostKobo) || '' },
		timeline: [
			{ label: 'Service requested', date: shortDate(b.createdAt) },
			{ label: 'Job completed', date: shortDate(b.completedAt) },
			{ label: 'Settled', date: shortDate(b.escrowReleasedAt) }
		],
		sections: [
			{
				title: 'The job',
				rows: [
					{ label: 'Service', value: b.serviceType },
					{ label: 'Requested for', value: shortDate(b.requestedDate) },
					{ label: 'Diagnosis', value: job.diagnosisNotes },
					{ label: 'Your notes', value: b.customerNotes }
				]
			},
			{
				title: 'Cost',
				rows: [
					{ label: 'Labour', value: kobo(job.laborCostKobo) },
					{ label: 'Total', value: kobo(job.totalCostKobo), strong: true }
				]
			}
		],
		items: parts.map((p) => ({ name: p.partName, qty: p.quantity, amount: kobo(p.unitCostKobo * p.quantity) })),
		note: 'A finished job: completed and settled. This record is read-only.'
	};
}
