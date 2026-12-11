import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PaymentSuccessful from '../PaymentSuccessful';

jest.mock('../../components/DeliveryCodeCard', () => ({ DeliveryCodeSuccessCard: () => <div data-testid="code-card" /> }));

const ORDER = {
	id: '7b2cee6d95e03d50ff34bed2',
	paymentMethod: 'WALLET',
	itemsPrice: 2851,
	shippingPrice: 1568,
	taxPrice: 214,
	totalPrice: 4633,
	orderItems: [{ id: 'i1', name: 'USB Wall Charger', quantity: 1, price: 2851 }]
};
const show = (o = ORDER) => render(<MemoryRouter><PaymentSuccessful userName="Yusuf Balogun" order={o} orderId={o.id} userEmail="a@b.c" /></MemoryRouter>);

describe('marketplace PaymentSuccessful (order placed)', () => {
	it('greets the customer and shows the items, reference and totals from the real order', () => {
		show();
		expect(screen.getByText('Order placed, Yusuf!')).toBeInTheDocument();
		expect(screen.getByText('USB Wall Charger')).toBeInTheDocument();
		expect(screen.getByText('#FF34BED2')).toBeInTheDocument();
		expect(screen.getByText('₦4,633')).toBeInTheDocument();
		expect(screen.getByText(/Paid from your AfricanShops wallet/)).toBeInTheDocument();
		expect(screen.getByText('Free')).toBeInTheDocument();
		expect(screen.getByTestId('code-card')).toBeInTheDocument();
	});

	it('a card order shows the Transaction fee that was charged and adds it to the total', () => {
		show({ ...ORDER, paymentMethod: 'PAYSTACK', paymentResult: { amount: 481016 } });
		expect(screen.getByText('₦177.16')).toBeInTheDocument();
		expect(screen.getByText('₦4,810.16')).toBeInTheDocument();
		expect(screen.queryByText(/Paid from your AfricanShops wallet/)).toBeNull();
	});

	it('never itemises a platform fee and leaves out dropped items', () => {
		show({ ...ORDER, orderItems: [...ORDER.orderItems, { id: 'i2', name: 'Cancelled Thing', quantity: 1, price: 9, isCanceled: true }] });
		expect(screen.queryByText(/commission|platform fee/i)).toBeNull();
		expect(screen.queryByText('Cancelled Thing')).toBeNull();
	});
});
