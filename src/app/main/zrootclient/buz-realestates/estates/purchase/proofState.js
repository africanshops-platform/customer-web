/**
 * How a payment the buyer sent is described on the purchase page (reg-301). The server sends a state per payment (CONFIRMED, PENDING,
 * REJECTED); payments sent before states existed arrive as PENDING or CONFIRMED already derived, so this only maps words.
 */
const STATES = {
	CONFIRMED: { label: 'Confirmed', tone: '#15803d' },
	PENDING: { label: 'Waiting for our finance team', tone: '#9a3412' },
	REJECTED: { label: 'Not accepted: please contact us', tone: '#b91c1c' }
};

/**
 * `purchaseConfirmed` covers payments sent before states existed (or while the old server is still live): with no state of their own they
 * follow the purchase, which staff move past "waiting for payment verification" only once they confirm the money.
 */
export function proofState(proof, purchaseConfirmed = false) {
	if (!proof?.status) return purchaseConfirmed ? STATES.CONFIRMED : STATES.PENDING;
	return STATES[proof.status] || STATES.PENDING;
}
