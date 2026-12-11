import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PayFromWallet from '../PayFromWallet';
import * as hooks from '../useWalletPay';

jest.mock('../useWalletPay');

const ORDER = { foodCartItems: [{ quantity: 2 }], totalPrice: 3725 };
const typePin = (v) => fireEvent.paste(screen.getByLabelText('Transaction PIN digit 1'), { clipboardData: { getData: () => v } });
const RECEIPT = { status: 'BOOKED', orderId: 'ord1', amountKobo: 372500, feeLabel: 'Free', walletBalanceBeforeKobo: '10000000', walletBalanceAfterKobo: '9627500' };

describe.each(['FOOD', 'MARKETPLACE'])('PayFromWallet for a %s cart (reg-170)', (kind) => {
	const setup = (getOrderResult = ORDER) => {
		const food = jest.fn().mockResolvedValue({ data: RECEIPT });
		const market = jest.fn().mockResolvedValue({ data: RECEIPT });
		const other = jest.fn();
		hooks.useWalletPayInfo.mockReturnValue({ enabled: true, balanceKobo: '10000000', loading: false, failed: false, retry: jest.fn() });
		hooks.useWalletPayFood.mockReturnValue({ mutateAsync: food, isLoading: false });
		hooks.useWalletPayMarketplace.mockReturnValue({ mutateAsync: market, isLoading: false });
		hooks.useWalletPayBooking.mockReturnValue({ mutateAsync: other, isLoading: false });
		hooks.useWalletPayEngineering.mockReturnValue({ mutateAsync: other, isLoading: false });
		const getOrder = jest.fn().mockReturnValue(getOrderResult);

		return { used: kind === 'FOOD' ? food : market, unused: kind === 'FOOD' ? market : food, other, getOrder };
	};

	it('sends the cart session, the order from the page and the PIN, needs no guest details, and shows the receipt', async () => {
		const { used, unused, other, getOrder } = setup();
		const onPaid = jest.fn();
		render(<PayFromWallet kind={kind} reservationId="c1" amountKobo={372500} getOrder={getOrder} onPaid={onPaid} />);
		expect(screen.queryByText(/Fill in your name/)).toBeNull();
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /Pay .* from wallet/ }));
		await waitFor(() => expect(used).toHaveBeenCalledTimes(1));
		expect(used).toHaveBeenCalledWith({ cartSessionId: 'c1', order: ORDER, transactionPin: '123456' });
		expect(unused).not.toHaveBeenCalled();
		expect(other).not.toHaveBeenCalled();
		await waitFor(() => expect(screen.getByTestId('wallet-receipt')).toBeInTheDocument());
		expect(screen.getByText(/Your order is placed/)).toBeInTheDocument();
		expect(onPaid).toHaveBeenCalledWith(RECEIPT);
	});

	it('sends nothing when the page has no order to give', async () => {
		const { used, getOrder } = setup(null);
		render(<PayFromWallet kind={kind} reservationId="c1" amountKobo={372500} getOrder={getOrder} onPaid={jest.fn()} />);
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /Pay .* from wallet/ }));
		await waitFor(() => expect(getOrder).toHaveBeenCalled());
		expect(used).not.toHaveBeenCalled();
		expect(screen.queryByTestId('wallet-receipt')).toBeNull();
	});
});
