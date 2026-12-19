/**
 * How a payment the buyer sent is described on the purchase page (reg-301). The server sends a state per payment (CONFIRMED, PENDING,
 * REJECTED); payments sent before states existed arrive as PENDING or CONFIRMED already derived, so this only maps words.
 */
const STATES = {
	CONFIRMED: { label: 'Confirmed', tone: '#15803d' },
	PENDING: { label: 'Waiting for our finance team', tone: '#9a3412' },
	REJECTED: { label: 'Not accepted: please contact us', tone: '#b91c1c' }
};

export function proofState(proof) {
	return STATES[proof?.status] || STATES.PENDING;
}
