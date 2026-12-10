import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PayFromWallet from '../PayFromWallet';
import * as hooks from '../useWalletPay';

jest.mock('../useWalletPay');

const typePin = (v) => fireEvent.paste(screen.getByLabelText('Transaction PIN digit 1'), { clipboardData: { getData: () => v } });
const RECEIPT = { status: 'BOOKED', orderId: 'ord1', amountKobo: 372500, feeLabel: 'Free', walletBalanceBeforeKobo: '10000000', walletBalanceAfterKobo: '9627500' };

describe('PayFromWallet as a modal (reg-170)', () => {
	let food;
	beforeEach(() => {
		food = jest.fn();
		hooks.useWalletPayInfo.mockReturnValue({ enabled: true, balanceKobo: '10000000', loading: false, failed: false, retry: jest.fn() });
		hooks.useWalletPayFood.mockReturnValue({ mutateAsync: food, isLoading: false });
		['useWalletPayMarketplace', 'useWalletPayBooking', 'useWalletPayEngineering'].forEach((h) => hooks[h].mockReturnValue({ mutateAsync: jest.fn(), isLoading: false }));
	});

	it('shows only a button until opened, then the PIN card in a dialog', () => {
		render(<PayFromWallet modal kind="FOOD" reservationId="c1" amountKobo={372500} getOrder={() => ({ totalPrice: 1 })} onPaid={jest.fn()} />);
		expect(screen.queryByRole('dialog')).toBeNull();
		fireEvent.click(screen.getByTestId('wallet-open'));
		expect(screen.getByRole('dialog')).toBeInTheDocument();
		expect(screen.getByLabelText('Transaction PIN digit 1')).toBeInTheDocument();
	});

	it('keeps the loading layer up while paying and after confirmation, with no way to close', async () => {
		let release;
		food.mockReturnValue(new Promise((r) => { release = r; }));
		const onPaid = jest.fn();
		render(<PayFromWallet modal kind="FOOD" reservationId="c1" amountKobo={372500} getOrder={() => ({ totalPrice: 1 })} onPaid={onPaid} />);
		fireEvent.click(screen.getByTestId('wallet-open'));
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /Pay .* from wallet/ }));
		await waitFor(() => expect(screen.getByTestId('wallet-loading')).toBeInTheDocument());
		expect(screen.getByText('Confirming your payment')).toBeInTheDocument();
		expect(screen.queryByLabelText('Close')).toBeNull();
		release({ data: RECEIPT });
		await waitFor(() => expect(onPaid).toHaveBeenCalledWith(RECEIPT));
		expect(screen.getByTestId('wallet-loading')).toBeInTheDocument();
		expect(screen.getByText('Payment confirmed')).toBeInTheDocument();
		expect(screen.queryByLabelText('Close')).toBeNull();
	});

	it('can be closed before paying', () => {
		render(<PayFromWallet modal kind="FOOD" reservationId="c1" amountKobo={372500} getOrder={() => ({ totalPrice: 1 })} onPaid={jest.fn()} />);
		fireEvent.click(screen.getByTestId('wallet-open'));
		fireEvent.click(screen.getByLabelText('Close'));
		expect(screen.getByTestId('wallet-open')).toBeInTheDocument();
	});
});
