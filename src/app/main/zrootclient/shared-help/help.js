export const TOPICS = [
	{ key: 'missing', icon: '📦', label: 'Item missing', category: 'ORDER_ISSUE' },
	{ key: 'damaged', icon: '💔', label: 'Damaged or wrong item', category: 'ORDER_ISSUE' },
	{ key: 'late', icon: '⏰', label: 'Late or not arrived', category: 'ORDER_ISSUE' },
	{ key: 'payment', icon: '💳', label: 'Payment problem', category: 'PAYMENT' },
	{ key: 'other', icon: '❓', label: 'Something else', category: 'OTHER' }
];

export const TYPE_NAMES = { GOODS: 'goods order', FOOD: 'food order', STAY: 'stay', REPAIR: 'repair job' };

export const STATUS = {
	OPEN: { label: 'Sent', tone: 'blue' },
	IN_PROGRESS: { label: 'We are looking', tone: 'amber' },
	RESOLVED: { label: 'Resolved', tone: 'green' },
	CLOSED: { label: 'Closed', tone: 'grey' }
};

export const helpUrl = (type, id) => `/help/new?type=${type}&id=${encodeURIComponent(id)}`;

/** What is sent. The server confirms the order is the signed-in user's before saving anything. */
export function ticketBody({ type, id, topic, itemIds, body }) {
	const chosen = TOPICS.find((t) => t.key === topic) || TOPICS[TOPICS.length - 1];
	return {
		subject: chosen.label,
		category: chosen.category,
		body: body.trim(),
		...(type && id ? { related: { type, id, itemIds } } : {})
	};
}
