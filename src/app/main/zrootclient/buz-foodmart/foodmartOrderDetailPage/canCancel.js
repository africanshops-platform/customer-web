/**
 * Mirrors the server's rule (founder, 5 Dec 2026), only to decide whether to offer the button; the server decides.
 * Never once sent out; chef-booked only before the market run; made-to-order only before the kitchen starts.
 */
export function canCancelFood(o) {
	if (!o?.isPaid || o.isCancelled || o.isShipped || o.isDelivered) return false;
	if (['DECLINED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.kitchenStage)) return false;
	if (o.track === 'COOK_TO_ORDER') return ['AWAITING_ACCEPTANCE', 'ACCEPTED'].includes(o.kitchenStage);
	if (o.track === 'A_LA_CARTE') return o.kitchenStage === 'RECEIVED';
	return true;
}
