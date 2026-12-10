import { render, screen, fireEvent } from '@testing-library/react';
import PaymentChoice from '../PaymentChoice';
import * as hooks from '../wallet-pay/useWalletPay';

jest.mock('../wallet-pay/useWalletPay');

const OPTIONS = [{ keycode: 'PAYSTACK', type: 'Paystack', available: true }, { keycode: 'FLUTTERWAVE', type: 'Flutterwave', available: false, note: 'Coming soon' }];
const wallet = (over = {}) => hooks.useWalletPayInfo.mockReturnValue({ enabled: true, balanceKobo: '10000000', loading: false, failed: false, retry: jest.fn(), ...over });

describe('PaymentChoice (reg-170)', () => {
	it('shows what each way costs: the wallet is the cart with a Free fee, the card adds the fee', () => {
		wallet();
		render(<PaymentChoice options={OPTIONS} selected="" onSelect={jest.fn()} cartKobo={415300} cardFeeKobo={16985} />);
		expect(screen.getByText('₦4,153.00')).toBeInTheDocument();
		expect(screen.getByText('₦4,322.85')).toBeInTheDocument();
		expect(screen.getByText(/Transaction fee: Free/)).toBeInTheDocument();
		expect(screen.getByText(/Saves ₦169.85/)).toBeInTheDocument();
		expect(screen.getByText(/Includes ₦169.85 Transaction fee/)).toBeInTheDocument();
		expect(screen.getByText(/Pick a way to pay/)).toBeInTheDocument();
		expect(screen.getByText('Flutterwave')).toBeInTheDocument();
	});

	it('picking a way tells the page; a wallet that is short cannot be picked and says by how much', () => {
		wallet();
		const onSelect = jest.fn();
		const { unmount } = render(<PaymentChoice options={OPTIONS} selected="" onSelect={onSelect} cartKobo={415300} cardFeeKobo={0} />);
		fireEvent.click(screen.getAllByRole('radio')[0]);
		expect(onSelect).toHaveBeenCalledWith('WALLET');
		unmount();
		wallet({ balanceKobo: '100000' });
		render(<PaymentChoice options={OPTIONS} selected="" onSelect={onSelect} cartKobo={415300} cardFeeKobo={0} />);
		expect(screen.getAllByRole('radio')[0]).toBeDisabled();
		expect(screen.getByText(/short by ₦3,153.00/)).toBeInTheDocument();
	});

	it('the wallet is not offered when the option is off, and a card still is', () => {
		wallet({ enabled: false });
		render(<PaymentChoice options={OPTIONS} selected="PAYSTACK" onSelect={jest.fn()} cartKobo={415300} cardFeeKobo={0} />);
		expect(screen.queryByText('AfricanShops Wallet')).toBeNull();
		expect(screen.getByText('Pay with card or bank')).toBeInTheDocument();
	});
});
