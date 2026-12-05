import { availablePaymentOptions } from '../usePaymentOptions';

jest.mock('app/configs/data/client/RepositoryAuthClient', () => ({ getCheckoutPaymentOptions: jest.fn() }));

const known = [{ keycode: 'PAYSTACK' }, { keycode: 'FLUTTERWAVE' }];
const codes = (data) => availablePaymentOptions(known, data).map((p) => p.keycode);

describe('availablePaymentOptions', () => {
	it('shows only what the server says is available', () => {
		expect(codes({ options: [{ code: 'PAYSTACK', available: true }] })).toEqual(['PAYSTACK']);
		expect(codes({ options: [{ code: 'PAYSTACK', available: false }] })).toEqual([]);
	});

	it('keeps Paystack only when the list cannot be read', () => {
		expect(codes(undefined)).toEqual(['PAYSTACK']);
	});
});
