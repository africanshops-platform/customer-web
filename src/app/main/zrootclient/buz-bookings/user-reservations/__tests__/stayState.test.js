import { paymentMethodLabel, stayState } from '../stayState';

describe('stay state and payment method', () => {
	it('unpaid waits for payment', () => expect(stayState({ isPaid: false })).toMatchObject({ label: 'Waiting for payment', tone: 'amber' }));
	it('paid and not started is booked, not "not fulfilled"', () => expect(stayState({ isPaid: true })).toMatchObject({ label: 'Booked and paid', tone: 'green' }));
	it('checked in, then completed', () => {
		expect(stayState({ isPaid: true, isCheckIn: true }).label).toBe('Checked in');
		expect(stayState({ isPaid: true, isCheckIn: true, isCheckOut: true }).label).toBe('Stay completed');
		expect(stayState({ isPaid: true, isTripFullfiled: true }).label).toBe('Stay completed');
	});
	it('wallet reference shows the wallet; card shows the processor tidied', () => {
		expect(paymentMethodLabel({ paymentResult: { reference: 'BKW-1' }, paymentdatas: { paymentMethod: 'PAYSTACK' } })).toBe('AfricanShops wallet');
		expect(paymentMethodLabel({ paymentdatas: { paymentMethod: 'PAYSTACK' } })).toBe('Paystack');
		expect(paymentMethodLabel({})).toBe('Not specified');
	});
});
