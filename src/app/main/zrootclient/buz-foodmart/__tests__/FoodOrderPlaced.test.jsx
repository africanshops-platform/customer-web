import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FoodOrderPlaced from '../FoodOrderPlaced';

jest.mock('../../buz-marketplace/components/DeliveryCodeCard', () => ({ DeliveryCodeSuccessCard: () => <div data-testid="code-card" /> }));

const ORDER = { id: '74adcbf18a72bd0f88c24237', paymentMethod: 'WALLET', itemsPrice: 1354, shippingPrice: 2697, taxPrice: 102, totalPrice: 4153, foodOrderItems: [{ id: 'i1', name: 'Zobo Drink', quantity: 1, price: 1354 }] };
const show = (o = ORDER, extra = {}) => render(<MemoryRouter><FoodOrderPlaced userName="Test Customer" order={o} orderId={o.id} userEmail="a@b.c" isDelivery {...extra} /></MemoryRouter>);

describe('FoodOrderPlaced', () => {
	it('greets the customer and shows the ticket with items, reference and totals', () => {
		show();
		expect(screen.getByText('Order placed, Test!')).toBeInTheDocument();
		expect(screen.getByText('Zobo Drink')).toBeInTheDocument();
		expect(screen.getByText('#8C24237'.replace('8C24237', '0C88C24237'.slice(-8)))).toBeInTheDocument();
		expect(screen.getByText('₦4,153')).toBeInTheDocument();
		expect(screen.getByText(/Paid from your AfricanShops wallet/)).toBeInTheDocument();
	});

	it('shows the Transaction fee as Free for a wallet order and never itemises a platform fee', () => {
		show();
		expect(screen.getByText('Free')).toBeInTheDocument();
		expect(screen.queryByText(/commission|platform fee/i)).toBeNull();
	});

	it('shows the delivery code card only for delivery orders', () => {
		show();
		expect(screen.getByTestId('code-card')).toBeInTheDocument();
	});

	it('hides it for collection', () => {
		show(ORDER, { isDelivery: false });
		expect(screen.queryByTestId('code-card')).toBeNull();
		expect(screen.getByText('Ready for you to collect')).toBeInTheDocument();
	});

	it('a card order shows the Transaction fee that was charged and adds it to the total (the order itself keeps the total without it)', () => {
		const card = { ...ORDER, paymentMethod: 'PAYSTACK', itemsPrice: 1354, shippingPrice: 1950, taxPrice: 102, totalPrice: 3406 };
		show(card, { cardFeeKobo: 15847 });
		expect(screen.getByText('₦158.47')).toBeInTheDocument();
		expect(screen.getByText('₦3,564.47')).toBeInTheDocument();
		expect(screen.queryByText('Free')).toBeNull();
		expect(screen.getByText('✓ Payment received')).toBeInTheDocument();
	});

	it('a wallet order ignores any fee passed in and stays Free', () => {
		show(ORDER, { cardFeeKobo: 15847 });
		expect(screen.getByText('Free')).toBeInTheDocument();
		expect(screen.getByText('₦4,153')).toBeInTheDocument();
	});
});
