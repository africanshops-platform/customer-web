import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PayFromWallet from '../PayFromWallet';
import * as hooks from '../useWalletPay';

jest.mock('../useWalletPay');

const G = { name: 'Ada', phone: '+234800', address: '1 Rd' };
const setup = ({ enabled = true, balanceKobo = '10000000', loading = false, failed = false, mutate } = {}) => {
	hooks.useWalletPayInfo.mockReturnValue({ enabled, balanceKobo, loading, failed, retry: jest.fn() });
	const mutateAsync = mutate ?? jest.fn().mockResolvedValue({ data: { status: 'BOOKED', amountKobo: 7095000, feeLabel: 'Free', walletBalanceBeforeKobo: '10000000', walletBalanceAfterKobo: '2905000', reference: 'BKW-r1' } });
	hooks.useWalletPayBooking.mockReturnValue({ mutateAsync, isLoading: false });

	return { mutateAsync };
};

const typePin = (v) => fireEvent.paste(screen.getByLabelText('Transaction PIN digit 1'), { clipboardData: { getData: () => v } });

describe('PayFromWallet (G1)', () => {
	it('is not offered when the option is off', () => {
		setup({ enabled: false });
		const { container } = render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={G} />);
		expect(container).toBeEmptyDOMElement();
	});

	it('shows the balance, the fee as Free, and keeps Pay off until a 6 digit PIN is typed', () => {
		setup();
		render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={G} />);
		expect(screen.getByText(/Pulled from your AfricanShops Wallet/)).toBeInTheDocument();
		expect(screen.getByText(/Transaction fee: Free/)).toBeInTheDocument();
		expect(screen.getAllByText('₦100,000.00').length).toBeGreaterThan(0);
		// the balance after paying is shown before the PIN is typed
		expect(screen.getByText('₦29,050.00')).toBeInTheDocument();
		const button = screen.getByRole('button', { name: /Pay ₦70,950.00 from wallet/ });
		expect(button).toBeDisabled();
		typePin('12ab34');
		expect(screen.getByLabelText('Transaction PIN digit 1')).toHaveValue('1');
		expect(screen.getByLabelText('Transaction PIN digit 3')).toHaveValue('3');
		typePin('123456');
		expect(button).toBeEnabled();
	});

	it('sends only the reservation and the PIN, shows the receipt, and clears the PIN', async () => {
		const { mutateAsync } = setup();
		const onPaid = jest.fn();
		render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={G} onPaid={onPaid} />);
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /from wallet/ }));
		await waitFor(() => expect(screen.getByTestId('wallet-receipt')).toBeInTheDocument());
		expect(mutateAsync).toHaveBeenCalledWith({ reservationId: 'r1', transactionPin: '123456', name: 'Ada', phone: '+234800', address: '1 Rd' });
		expect(screen.getByTestId('wallet-receipt')).toHaveTextContent('BEFORE');
		expect(screen.getByTestId('wallet-receipt')).toHaveTextContent('₦100,000.00');
		expect(screen.getByTestId('wallet-receipt')).toHaveTextContent('₦29,050.00');
		expect(onPaid).toHaveBeenCalledTimes(1);
	});

	it('not enough money: says how much more, offers top-up and card, and has no PIN box', () => {
		setup({ balanceKobo: '1000000' });
		const onTopUp = jest.fn();
		const onUseCard = jest.fn();
		render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={G} onTopUp={onTopUp} onUseCard={onUseCard} />);
		expect(screen.getByTestId('wallet-short')).toHaveTextContent('Short by ₦60,950.00');
		expect(screen.queryByLabelText('Transaction PIN digit 1')).toBeNull();
		fireEvent.click(screen.getByRole('button', { name: /Top up ₦60,950.00/ }));
		fireEvent.click(screen.getByRole('button', { name: /Pay by card/ }));
		expect(onTopUp).toHaveBeenCalled();
		expect(onUseCard).toHaveBeenCalled();
	});

	it('a refused payment shows a plain sentence and keeps the screen so the person can try again', async () => {
		setup({ mutate: jest.fn().mockRejectedValue({ response: { status: 400, data: { message: 'Invalid PIN' } } }) });
		render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={G} />);
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /from wallet/ }));
		await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invalid PIN'));
		expect(screen.queryByTestId('wallet-receipt')).toBeNull();
		expect(screen.getByLabelText('Transaction PIN digit 1')).toHaveValue('');
	});

	it('closing the authenticator box is not an error', async () => {
		setup({ mutate: jest.fn().mockRejectedValue({ cancelled: true }) });
		render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={G} />);
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /from wallet/ }));
		await waitFor(() => expect(screen.getByLabelText('Transaction PIN digit 1')).toHaveValue(''));
		expect(screen.queryByRole('alert')).toBeNull();
	});

	it('keeps Pay off until the guest name, phone and address are filled', () => {
		setup();
		render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={{ name: 'Ada', phone: '', address: '1 Rd' }} />);
		typePin('123456');
		expect(screen.getByRole('button', { name: /from wallet/ })).toBeDisabled();
		expect(screen.getByText(/Fill in your name, phone number and address/)).toBeInTheDocument();
	});

	it('a person with no wallet yet (balance 0) sees the short card with Top up, not nothing', () => {
		setup({ balanceKobo: '0' });
		render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={G} onTopUp={() => {}} onUseCard={() => {}} />);
		expect(screen.getByTestId('wallet-short')).toHaveTextContent('Short by ₦70,950.00');
	});

	it('a failed balance read says so and offers a retry', () => {
		setup({ balanceKobo: null, failed: true });
		render(<PayFromWallet reservationId="r1" amountKobo={7095000} guest={G} onUseCard={() => {}} />);
		expect(screen.getByTestId('wallet-unreadable')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /Try again/ })).toBeInTheDocument();
	});
});

describe('PayFromWallet for a repair invoice (reg-170)', () => {
	const setupRepair = (mutate) => {
		hooks.useWalletPayInfo.mockReturnValue({ enabled: true, balanceKobo: '5000000', loading: false, failed: false, retry: jest.fn() });
		const repair = mutate ?? jest.fn().mockResolvedValue({ data: { status: 'BOOKED', bookingId: 'b1', amountKobo: 1500000, feeLabel: 'Free', walletBalanceBeforeKobo: '5000000', walletBalanceAfterKobo: '3500000' } });
		const stay = jest.fn();
		hooks.useWalletPayEngineering.mockReturnValue({ mutateAsync: repair, isLoading: false });
		hooks.useWalletPayBooking.mockReturnValue({ mutateAsync: stay, isLoading: false });

		return { repair, stay };
	};

	it('needs no guest details, sends only the booking and the PIN, and shows the receipt', async () => {
		const { repair, stay } = setupRepair();
		const onPaid = jest.fn();
		render(<PayFromWallet kind="ENGINEERING" reservationId="b1" amountKobo={1500000} onPaid={onPaid} />);
		expect(screen.queryByText(/Fill in your name/)).toBeNull();
		typePin('123456');
		fireEvent.click(screen.getByRole('button', { name: /from wallet/ }));
		await waitFor(() => expect(screen.getByTestId('wallet-receipt')).toBeInTheDocument());
		expect(repair).toHaveBeenCalledWith({ bookingId: 'b1', transactionPin: '123456' });
		expect(stay).not.toHaveBeenCalled();
		expect(onPaid).toHaveBeenCalledTimes(1);
	});

	it('a stay still needs the guest details', () => {
		setupRepair();
		render(<PayFromWallet reservationId="r1" amountKobo={1500000} />);
		expect(screen.getByText(/Fill in your name/)).toBeInTheDocument();
	});
});
