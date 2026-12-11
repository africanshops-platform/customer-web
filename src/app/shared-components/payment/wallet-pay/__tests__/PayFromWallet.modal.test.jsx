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

	it('works the same for a stay and a repair: a button, then a blocking dialog that confirms with the right call', async () => {
		const stay = jest.fn().mockResolvedValue({ data: { ...RECEIPT, orderId: undefined, reservationId: 'r1' } });
		const repair = jest.fn().mockResolvedValue({ data: { ...RECEIPT, orderId: undefined, bookingId: 'b1' } });
		hooks.useWalletPayBooking.mockReturnValue({ mutateAsync: stay, isLoading: false });
		hooks.useWalletPayEngineering.mockReturnValue({ mutateAsync: repair, isLoading: false });

		const onStay = jest.fn();
		const first = render(<PayFromWallet modal reservationId="r1" amountKobo={372500} guest={{ name: 'Ada Demo', phone: '+2348000000000', address: '1 Test Road' }} onPaid={onStay} />);
		fireEvent.click(screen.getByTestId('wallet-open'));
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /Pay .* from wallet/ }));
		await waitFor(() => expect(onStay).toHaveBeenCalled());
		expect(stay).toHaveBeenCalledWith(expect.objectContaining({ reservationId: 'r1', transactionPin: '123456', name: 'Ada Demo' }));
		expect(screen.getByTestId('wallet-loading')).toBeInTheDocument();
		first.unmount();

		const onRepair = jest.fn();
		render(<PayFromWallet modal kind="ENGINEERING" reservationId="b1" amountKobo={372500} onPaid={onRepair} />);
		fireEvent.click(screen.getByTestId('wallet-open'));
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /Pay .* from wallet/ }));
		await waitFor(() => expect(onRepair).toHaveBeenCalled());
		expect(repair).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('wallet-loading')).toBeInTheDocument();
	});
});
