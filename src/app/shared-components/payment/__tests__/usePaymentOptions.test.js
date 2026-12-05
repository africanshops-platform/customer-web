import { listedPaymentOptions } from '../usePaymentOptions';

jest.mock('app/configs/data/client/RepositoryAuthClient', () => ({ getCheckoutPaymentOptions: jest.fn() }));

const known = [{ keycode: 'PAYSTACK', type: 'Paystack', desc: 'Card' }];

describe('listedPaymentOptions', () => {
	it('lists what the server sends, greying what cannot be chosen', () => {
		const out = listedPaymentOptions(known, {
			options: [
				{ code: 'PAYSTACK', label: 'Paystack', available: false, state: 'UNAVAILABLE' },
				{ code: 'FLUTTERWAVE', label: 'Flutterwave', available: false, state: 'COMING_SOON' }
			]
		});
		expect(out.map((p) => [p.keycode, p.type, p.available, p.note])).toEqual([
			['PAYSTACK', 'Paystack', false, 'Temporarily unavailable'],
			['FLUTTERWAVE', 'Flutterwave', false, 'Coming soon']
		]);
	});

	it('keeps Paystack only when the list cannot be read', () => {
		expect(listedPaymentOptions(known, undefined).map((p) => [p.keycode, p.available])).toEqual([['PAYSTACK', true]]);
	});
});
