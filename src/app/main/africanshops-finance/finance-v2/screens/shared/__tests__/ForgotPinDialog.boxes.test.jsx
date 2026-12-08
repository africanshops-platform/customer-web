import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ForgotPinDialog from '../ForgotPinDialog';

const mockRequest = jest.fn();
const mockConfirm = jest.fn();
jest.mock('../../../hooks/useFintechApi', () => ({
	useRequestPinReset: () => ({ mutate: mockRequest, isLoading: false }),
	useConfirmPinReset: () => ({ mutate: mockConfirm, isLoading: false })
}));

const tokens = { cardBg: '#fff', textPrimary: '#111', textMuted: '#666', pageBg: '#fff', borderColor: '#ddd', accentSolid: '#e60', accentGradient: '#e60', warning: '#a60', danger: '#b00' };
const paste = (label, value) => fireEvent.paste(screen.getByLabelText(`${label}, digit 1`), { clipboardData: { getData: () => value } });

async function openVerify() {
	mockRequest.mockResolvedValue({});
	render(<ForgotPinDialog open onClose={jest.fn()} tokens={tokens} />);
	fireEvent.click(screen.getByRole('button', { name: /send verification code/i }));
	await waitFor(() => expect(screen.getByLabelText('Verification code, digit 1')).toBeInTheDocument());
}

describe('forgot PIN: the code and both PINs are single digit boxes (reg-175)', () => {
	it('shows six boxes for the emailed code (visible), the new PIN and the confirmation (masked)', async () => {
		await openVerify();
		expect(screen.getAllByLabelText(/Verification code, digit/)).toHaveLength(6);
		expect(screen.getAllByLabelText(/New 6-digit PIN, digit/)).toHaveLength(6);
		expect(screen.getAllByLabelText(/Confirm new PIN, digit/)).toHaveLength(6);
		expect(screen.getByLabelText('Verification code, digit 1')).toHaveAttribute('type', 'text');
		expect(screen.getByLabelText('New 6-digit PIN, digit 1')).toHaveAttribute('type', 'password');
	});

	it('keeps Confirm off until the code is complete and the PINs match, and says when they differ', async () => {
		await openVerify();
		const confirm = screen.getByRole('button', { name: /(confirm|reset|set)/i });
		paste('Verification code', '123456');
		paste('New 6-digit PIN', '246810');
		paste('Confirm new PIN', '246811');
		expect(screen.getByText('PINs do not match')).toBeInTheDocument();
		expect(confirm).toBeDisabled();
		paste('Confirm new PIN', '246810');
		expect(screen.queryByText('PINs do not match')).toBeNull();
		expect(confirm).not.toBeDisabled();
	});
});
