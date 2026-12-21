import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as hooks from 'app/configs/data/server-calls/auth/userapp/a_estates/usePropertyAcquisitionRepo';
import PurchaseRoom from '../PurchaseRoom';

jest.mock('app/configs/data/server-calls/auth/userapp/a_estates/usePropertyAcquisitionRepo');
jest.mock('react-redux', () => ({ useSelector: () => ({ name: 'Demo Buyer Two' }) }));
jest.mock('src/app/auth/user/store/userSlice', () => ({ selectUser: () => null }));
jest.mock('../../EstatesShell', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.mock('../../EstatesMap', () => ({ __esModule: true, default: () => null }));
jest.mock('../../journey/JourneyNav', () => ({ __esModule: true, default: () => null }));
jest.mock('app/utils/Resizer', () => ({ imageFileResizer: jest.fn() }));

const quote = {
	propertyId: 'p1',
	agreedPrice: 41000000,
	totalDue: 41000000,
	home: { title: '2-Bedroom Terrace, plot A3', slug: 'a3' },
	reference: 'HOME-2D3E16',
	account: { accountName: 'Scanafrique Ltd', bankName: 'Polaris Bank', accountNumber: '4091841093' },
	plans: [
		{ downRate: 0.2, months: 12, deposit: 9000000, monthly: 3000000, interest: 4000000, total: 45000000 },
		{ downRate: 0.4, months: 18, deposit: 18614000, monthly: 1551166, interest: 5535000, total: 46535000 }
	]
};

const open = () => {
	hooks.useAcquisitionQuote.mockReturnValue({ data: { data: quote }, isLoading: false });
	hooks.useMyPurchase.mockReturnValue({ data: { data: {} }, isLoading: false });
	hooks.useSubmitPaymentProof.mockReturnValue({ mutate: jest.fn() });
	return render(
		<MemoryRouter initialEntries={['/realestate/property-acquisition/p1?direct=1']}>
			<Routes>
				<Route path="/realestate/property-acquisition/:offerId" element={<PurchaseRoom />} />
			</Routes>
		</MemoryRouter>
	);
};
const state = (id) => screen.getByTestId(id).getAttribute('data-step-state');
const file = (name) => new File(['x'], name, { type: 'application/pdf' });

describe('purchase room: four distinct steps (reg-345)', () => {
	it('starts at step 1; the later steps wait their turn', () => {
		open();
		expect(state('plan-picker')).toBe('now');
		expect(state('transfer-card')).toBe('locked');
		expect(state('documents-card')).toBe('locked');
		expect(state('proof-card')).toBe('locked');
		expect(screen.getByText('Step 1 of 4: choose how you want to pay')).toBeInTheDocument();
	});

	it('shows what the buyer pays today and the monthly picture, and the deposit wording says what it is of', () => {
		open();
		fireEvent.click(screen.getByTestId('pay-plan'));
		expect(screen.getByTestId('pay-today')).toHaveTextContent('18,614,000');
		expect(screen.getByTestId('plan-blocks').children).toHaveLength(1 + 18);
		expect(screen.getByText(/The deposit is 40% of the total with the plan/)).toBeInTheDocument();
		fireEvent.click(screen.getByTestId('pay-full'));
		expect(screen.getByTestId('pay-today')).toHaveTextContent('41,000,000');
		expect(screen.getByText('Paying in full has no interest.')).toBeInTheDocument();
	});

	it('Continue opens step 2 with the account on a card; the amount follows the plan', () => {
		open();
		fireEvent.click(screen.getByTestId('pay-plan'));
		fireEvent.click(screen.getByText('Continue to payment details ›'));
		expect(state('plan-picker')).toBe('done');
		expect(state('transfer-card')).toBe('now');
		expect(screen.getByText('Scanafrique Ltd')).toBeInTheDocument();
		expect(screen.getByTestId('transfer-amount')).toHaveTextContent('18,614,000');
		expect(screen.getByTestId('transfer-reference')).toHaveTextContent('HOME-2D3E16');
	});

	it('copies a field and says so', () => {
		const writeText = jest.fn();
		Object.assign(navigator, { clipboard: { writeText } });
		open();
		fireEvent.click(screen.getByText('Continue to payment details ›'));
		fireEvent.click(screen.getByLabelText('Copy 4091841093'));
		expect(writeText).toHaveBeenCalledWith('4091841093');
		expect(screen.getByText('Copied ✓')).toBeInTheDocument();
	});

	it('adding both documents moves on to step 4; Send waits for everything', () => {
		open();
		fireEvent.click(screen.getByText('Continue to payment details ›'));
		fireEvent.click(screen.getByText('I have made the transfer ›'));
		expect(state('documents-card')).toBe('now');
		fireEvent.change(screen.getByTestId('doc-id'), { target: { files: [file('id.pdf')] } });
		expect(state('documents-card')).toBe('now');
		fireEvent.change(screen.getByTestId('doc-address'), { target: { files: [file('addr.pdf')] } });
		expect(state('documents-card')).toBe('done');
		expect(state('proof-card')).toBe('now');
		const send = screen.getByRole('button', { name: /Send for confirmation/ });
		expect(send).toBeDisabled();
		expect(screen.getByTestId('proof-checklist')).toHaveTextContent('○ Receipt');
		fireEvent.change(screen.getByTestId('doc-receipt'), { target: { files: [file('r.pdf')] } });
		fireEvent.change(screen.getByLabelText('Bank reference'), { target: { value: 'NIP123' } });
		fireEvent.change(screen.getByLabelText('Contact phone'), { target: { value: '08000000000' } });
		expect(screen.getByTestId('proof-checklist')).not.toHaveTextContent('○');
		expect(send).toBeEnabled();
	});
});
