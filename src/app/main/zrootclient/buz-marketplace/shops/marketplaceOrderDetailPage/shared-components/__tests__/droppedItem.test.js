import { canTakeRefund, droppedLabel } from '../orderTracking';

const by = new Date(2026, 11, 30, 13, 5).toISOString();
const item = (over) => ({ isCanceled: true, droppedReason: 'MISSING', ...over });

describe('an item that did not come (reg-335)', () => {
	it('says where it stands: asked, offered to others, then refunded', () => {
		expect(droppedLabel(item({ supplyState: 'CHASING', supplyBy: by }))).toMatch(/^Delayed\. We are asking the seller, you will hear by 30 Dec, 1:05/);
		expect(droppedLabel(item({ supplyState: 'OPEN_GAP', supplyBy: by }))).toMatch(/^Looking for another seller until 30 Dec, 1:05/);
		expect(droppedLabel(item({ supplyState: 'CLAIMING' }))).toBe('Another seller is taking it');
		expect(droppedLabel(item({ supplyState: 'UNFILLED' }))).toBe('Unavailable, refund started');
		expect(droppedLabel(item({ droppedReason: 'CANCELED_BY_CUSTOMER' }))).toBe('Cancelled, refund requested');
		expect(droppedLabel(undefined)).toBe('Cancelled');
	});

	it('offers the refund once other sellers have it, not while its seller is being asked', () => {
		expect(canTakeRefund(item({ supplyState: 'OPEN_GAP' }))).toBe(true);
		expect(canTakeRefund(item({ supplyState: 'CHASING' }))).toBe(false);
		expect(canTakeRefund(item({ supplyState: 'CLAIMING' }))).toBe(false);
		expect(canTakeRefund(item({ supplyState: 'UNFILLED', refundDisputeId: 'd1' }))).toBe(false);
		expect(canTakeRefund({ isCanceled: true })).toBe(true);
		expect(canTakeRefund({ isCanceled: false })).toBe(false);
	});
});
