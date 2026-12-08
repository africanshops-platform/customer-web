import { fireEvent, render, screen } from '@testing-library/react';
import AddToFoodCartButton from '../AddToFoodCartButton';

const mockMutate = jest.fn();
jest.mock('app/configs/data/server-calls/auth/userapp/a_foodmart/useFoodMartsRepo', () => ({ useUpdateFoodCartItemQty: () => ({ mutate: mockMutate, isLoading: false }) }));

const item = (q) => [{ id: 'row1', quantity: q, martMenu: { id: 'dish1' } }];
const show = (props) => render(<AddToFoodCartButton productId="dish1" onSubmit={jest.fn()} {...props} />);

beforeEach(() => mockMutate.mockClear());

describe('food add-to-cart control', () => {
	it('not in the cart: one Add to cart button that adds', () => {
		const onSubmit = jest.fn();
		show({ cartItems: [], onSubmit });
		fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
		expect(onSubmit).toHaveBeenCalled();
		expect(screen.queryByLabelText('Increase quantity')).toBeNull();
	});
	it('in the cart: shows the count with minus and plus, never a second Add button', () => {
		show({ cartItems: item(2) });
		expect(screen.queryByRole('button', { name: /^add to cart/i })).toBeNull();
		fireEvent.click(screen.getByLabelText('Increase quantity'));
		expect(mockMutate).toHaveBeenCalledWith({ flag: 'increase', foodCartItemId: 'row1' });
		fireEvent.click(screen.getByLabelText('Decrease quantity'));
		expect(mockMutate).toHaveBeenCalledWith({ flag: 'decrease', foodCartItemId: 'row1' });
	});
	it('at one, the minus becomes remove and deletes the row', () => {
		show({ cartItems: item(1) });
		fireEvent.click(screen.getByLabelText('Remove from cart'));
		expect(mockMutate).toHaveBeenCalledWith({ flag: 'delete', foodCartItemId: 'row1' });
	});
	it('plus is off at the stock limit, and there is no cap without a stock number (cook-to-order)', () => {
		const { unmount } = show({ cartItems: item(3), stock: 3 });
		expect(screen.getByLabelText('Increase quantity')).toBeDisabled();
		unmount();
		show({ cartItems: item(3), stock: undefined });
		expect(screen.getByLabelText('Increase quantity')).not.toBeDisabled();
	});
});
