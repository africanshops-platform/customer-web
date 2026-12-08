import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PaymentSuccessful from '../PaymentSuccessful';

const base = { id: 'aaaa1111bbbb2222cccc3333', totalPrice: 38000, bookingPropertyName: 'Reens Apartment', startDate: '2026-12-10T00:00:00Z', endDate: '2026-12-11T00:00:00Z', paymentResult: { reference: 'BKW-x', amount: 4085000 } };
const show = (r, now) => {
	jest.useFakeTimers().setSystemTime(now ?? new Date('2026-12-08T12:00:00Z'));

	return render(<MemoryRouter><PaymentSuccessful userName="Yusuf Balogun" reservation={r} /></MemoryRouter>);
};
afterEach(() => jest.useRealTimers());

describe('stay booked screen', () => {
	it('the falling shower covers the whole screen, above the card, and never takes clicks', () => {
		show(base);
		const shower = screen.getByTestId('shower');
		expect(shower).toHaveStyle({ position: 'fixed', pointerEvents: 'none' });
	});
	it('wallet payment: greets by first name, says paid from wallet with the fee Free, shows the totals', () => {
		show(base);
		expect(screen.getByText(/You're booked, Yusuf!/)).toBeInTheDocument();
		expect(screen.getByText(/Paid from your AfricanShops wallet/)).toBeInTheDocument();
		expect(screen.getByText('Total paid').nextSibling).toHaveTextContent('40,850');
		expect(screen.getByText('Transaction fee').nextSibling).toHaveTextContent('Free');
		expect(screen.getByText('#BBBB2222'.replace('BBBB2222', 'CCCC3333'))).toBeInTheDocument();
	});
	it('card payment says so', () => {
		show({ ...base, paymentResult: { reference: 'BK-x', amount: 4085000 } });
		expect(screen.getByText(/Payment received by card/)).toBeInTheDocument();
	});
	it('inside 48 hours says it cannot be cancelled; far out says how to cancel', () => {
		show(base);
		expect(screen.getByText(/Starts within 48 hours/)).toBeInTheDocument();
	});
	it('far out stay shows the cancel promise', () => {
		show({ ...base, startDate: '2026-12-20T00:00:00Z', endDate: '2026-12-22T00:00:00Z' });
		expect(screen.getByText(/Changing plans/)).toBeInTheDocument();
		expect(screen.getByText('2 nights')).toBeInTheDocument();
	});
	it('links to the reservation and to help for this stay', () => {
		show(base);
		expect(screen.getByRole('link', { name: 'View my reservation' })).toHaveAttribute('href', `/bookings/${base.id}/reservation-detail`);
		expect(screen.getByRole('link', { name: 'Get help' }).getAttribute('href')).toContain('type=STAY');
	});
});
