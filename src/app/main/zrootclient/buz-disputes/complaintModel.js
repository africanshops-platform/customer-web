/**
 * reg-437: what a complaint says to its buyer and to its seller. The server sends the stage, the times and the amounts; this only chooses words.
 * The same words are in the other web app (buz-disputes / vendors-shop/disputes) and in both phone apps (features/disputes/utils/complaint.ts).
 */
export const naira = (kobo) =>
	`₦${(Number(kobo) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const when = (d) =>
	d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

const PILLS = {
	WAITING: ['Waiting for support', 'grey'],
	LOOKING: ['Support is looking', 'orange'],
	REFUND_DECIDED: ['Refund on its way', 'orange'],
	REFUND_SENT: ['Refund on its way', 'orange'],
	REFUNDED: ['Refunded', 'green'],
	FOR_SELLER: ['Closed', 'green'],
	NO_CHANGE: ['Closed, no change', 'grey']
};

export function pillOf(stage) {
	const [label, tone] = PILLS[stage] ?? PILLS.WAITING;
	return { label, tone };
}

export const isOpen = (c) => ['WAITING', 'LOOKING'].includes(c.stage);

/** "Damaged: Sugar 1kg Pack" is the reason and the item; older complaints only have free words. */
export function titleOf(c) {
	const subject = c.subject ?? ''; // a table draws empty rows while it loads
	const name = c.item?.name ?? c.itemName ?? null;
	const at = subject.indexOf(': ');
	const words = name ? subject : null;
	return { name: name ?? subject, reason: at > 0 ? subject.slice(0, at) : words };
}

const onHold = (c) => Boolean(c.item?.held);
const payout = (c) => c.item?.cashOut?.payoutKobo ?? null;

/** What support decided, for the top of the page. Null while the complaint is open. */
export function decisionOf(c, side) {
	const seller = side === 'SELLER';
	switch (c.stage) {
		case 'REFUND_DECIDED':
		case 'REFUND_SENT':
			return seller
				? { good: false, title: 'Decided for the buyer', text: 'This sale is being refunded. It will not be paid out.' }
				: { good: true, title: 'Decided for you', text: 'Your refund is on its way to your wallet.' };
		case 'REFUNDED':
			return seller
				? { good: false, title: 'Decided for the buyer', text: 'This sale was refunded. It will not be paid out.' }
				: { good: true, title: 'You are refunded', text: `The money is back in your wallet${c.item?.refundedAt ? ` since ${when(c.item.refundedAt)}` : ''}.` };
		case 'FOR_SELLER':
			return seller
				? { good: true, title: 'Decided for you', text: { READY: 'The hold is off. You can cash out now.', CASHED_OUT: 'It is in your shop wallet.', PAID: 'It is in your shop wallet.' }[c.item?.cashOut?.state] ?? '' }
				: { good: false, title: 'Decided for the seller', text: 'Support found for the seller.' };
		case 'NO_CHANGE':
			return { good: false, title: 'Closed, no change', text: 'Nothing changes on this order.' };
		default:
			return null;
	}
}

/** One line under the title while it is open. */
export function nextOf(c, side) {
	if (c.stage === 'LOOKING') return 'You can still add a message.';
	if (side === 'BUYER') return 'We have your report. Support will look at it.';
	return onHold(c) ? 'Your money is on hold. Send your side now.' : 'Send your side now.';
}

/** The money card. `amount` is null when there is none to show, and the note says why. */
export function moneyOf(c, side) {
	if (!c.item) {
		return {
			amount: null,
			pill: null,
			note: c.itemFailed ? 'We could not load the item just now. Your complaint is safe.' : 'We could not tell which item of the order this is about.'
		};
	}
	const refund = { REFUND_DECIDED: 'Refund on its way', REFUND_SENT: 'Refund on its way', REFUNDED: 'Refunded' }[c.stage];
	const tone = c.stage === 'REFUNDED' ? 'green' : 'orange';
	if (refund) {
		return side === 'SELLER'
			? { amount: null, pill: { label: refund, tone: 'grey' }, note: 'This sale went back to the buyer. Nothing is paid out for it.' }
			: { amount: c.item.goodsKobo, pill: { label: refund, tone }, note: 'The price of the item.' };
	}
	if (side === 'SELLER') {
		if (isOpen(c)) {
			return onHold(c)
				? { amount: payout(c), pill: { label: 'On hold', tone: 'red' }, note: 'What you receive if it is decided for you.' }
				: { amount: payout(c), pill: null, note: 'What you receive for this item.' };
		}
		return { amount: payout(c), pill: null, note: 'What you receive for this item.' };
	}
	if (isOpen(c)) {
		return onHold(c)
			? { amount: c.item.goodsKobo, pill: { label: 'Held safely', tone: 'orange' }, note: 'The seller is not paid while this is open.' }
			: { amount: c.item.goodsKobo, pill: null, note: 'The price of the item.' };
	}
	return { amount: c.item.goodsKobo, pill: null, note: 'The price of the item.' };
}

/** Delivered, reported, looked at, decided. */
export function stepsOf(c) {
	const decided = !isOpen(c);
	const looking = c.stage === 'LOOKING';
	return [
		...(c.item?.deliveredAt ? [{ mark: 'done', title: 'Delivered', sub: when(c.item.deliveredAt) }] : []),
		{ mark: 'done', title: 'Problem reported', sub: when(c.createdAt) },
		...(decided && !c.lookingSince
			? []
			: [{ mark: decided ? 'done' : 'now', title: looking || decided ? 'Support is looking' : 'Waiting for support', sub: c.lookingSince ? `Since ${when(c.lookingSince)}` : 'Nobody has it yet' }]),
		{ mark: decided ? 'done' : 'next', title: decided ? 'Support decided' : 'Support decides', sub: decided ? when(c.decidedAt) : 'You will get a message and an email' }
	];
}

/** The photos in two groups, side by side. The second group belongs to whoever raised the complaint. */
export function photosOf(c) {
	return [
		{ title: 'At delivery', photos: (c.deliveryPhotos ?? []).map((p) => ({ id: p.id, url: p.url, at: p.takenAt })) },
		{ title: c.raisedBy === 'MERCHANT' ? 'From the seller' : 'From the buyer', photos: (c.photos ?? []).map((p) => ({ id: p.id, url: p.url, at: p.addedAt })) }
	];
}
