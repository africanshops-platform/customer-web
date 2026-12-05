import { cancelledStayCard, foodCard, goodsCard, sealedGoodsDetail, stayCard, stepsDone } from '../models';

describe('my activity cards', () => {
	it('counts steps from the furthest one reached', () => {
		expect(stepsDone([true, false, true, false])).toBe(3);
	});

	it('sends an unpaid order to payment, with no help link', () => {
		const c = goodsCard({ id: 'o1', isPaid: false, totalPrice: 500 });
		expect(c).toMatchObject({ group: 'unpaid', to: '/marketplace/review-cart', action: 'Complete payment' });
		expect(c.help).toBeUndefined();
	});

	it('groups paid, finished and declined orders', () => {
		expect(goodsCard({ id: 'o', isPaid: true, isShipped: true })).toMatchObject({ group: 'open', state: 'On the way', done: 3 });
		expect(foodCard({ id: 'f', isPaid: true, kitchenStage: 'DECLINED' })).toMatchObject({ group: 'cancelled', state: 'Declined' });
		expect(foodCard({ id: 'f' }, true)).toMatchObject({ group: 'done', to: '/foodmarts/user/food-orders/f/view' });
		expect(stayCard({ id: 's', isPaid: true, isCheckIn: true })).toMatchObject({ state: 'Checked in', to: '/bookings/s/reservation-detail' });
	});

	it('offers a refund request only for a paid cancelled stay not yet asked for', () => {
		const row = { _id: 'c1', cancelledBookedReservation: { id: 'r', isPaid: true } };
		expect(cancelledStayCard(row).refundId).toBe('c1');
		expect(cancelledStayCard({ ...row, isRefundRequested: true }).refundId).toBeUndefined();
	});

	it('shows what was paid on a finished item, never a fee', () => {
		const d = sealedGoodsDetail({ id: 's1', sealedOrderItem: { name: 'Cooler', price: 100, quantity: 2, orderId: 'o' } });
		expect(d.headline.value).toBe('₦200.00');
		expect(JSON.stringify(d)).not.toMatch(/commission|platform/i);
	});
});
