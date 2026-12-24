import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import AddressFields from '../AddressFields';

function Harness({ start = '', spy }) {
	const [v, setV] = useState(start);

	return (
		<>
			<AddressFields value={v} onChange={(x) => { setV(x); spy?.(x); }} />
			<button type="button" onClick={() => setV('7, Wuse Road, Abuja')}>pick saved</button>
		</>
	);
}
const type = (id, text) => fireEvent.change(screen.getByTestId(`address-${id}`), { target: { value: text } });

describe('AddressFields (reg-204)', () => {
	it('joins the fields into the one line as they are typed and shows what the rider will get', () => {
		const spy = jest.fn();

		render(<Harness spy={spy} />);
		type('house', '12');
		type('street', 'Demo Street');
		type('city', 'Garki, Abuja');
		type('landmark', 'opposite the filling station');
		expect(spy).toHaveBeenLastCalledWith('12, Demo Street, Garki, Abuja. Landmark: opposite the filling station');
		expect(screen.getByTestId('address-preview')).toHaveTextContent('12, Demo Street, Garki, Abuja. Landmark: opposite the filling station');
	});

	it('opens an existing line in the fields and refills them when a saved address is picked from outside', () => {
		render(<Harness start="12 Demo Street, Garki, Abuja" />);
		expect(screen.getByTestId('address-house')).toHaveValue('12');
		expect(screen.getByTestId('address-street')).toHaveValue('Demo Street');
		fireEvent.click(screen.getByText('pick saved'));
		expect(screen.getByTestId('address-house')).toHaveValue('7');
		expect(screen.getByTestId('address-street')).toHaveValue('Wuse Road');
		expect(screen.getByTestId('address-city')).toHaveValue('Abuja');
	});

	it('names what is missing once a field has been left, and not before', () => {
		render(<Harness />);
		expect(screen.queryByText('Add your house or plot number')).toBeNull();
		fireEvent.blur(screen.getByTestId('address-house'));
		expect(screen.getByText('Add your house or plot number')).toBeInTheDocument();
		type('house', 'Garki');
		fireEvent.blur(screen.getByTestId('address-house'));
		expect(screen.getByText('Use a number, or start with Plot, No, Block or Flat')).toBeInTheDocument();
	});
});

describe('AddressFields without a landmark box (food checkout has its own)', () => {
	it('hides the landmark field and still joins the other three', () => {
		const spy = jest.fn();

		render(<AddressFields value="" onChange={spy} withLandmark={false} />);
		expect(screen.queryByTestId('address-landmark')).toBeNull();
		fireEvent.change(screen.getByTestId('address-house'), { target: { value: '12' } });
		expect(spy).toHaveBeenLastCalledWith('12');
	});

	it('marks a skipped house number once a later box has been left', () => {
		render(<Harness />);
		type('street', 'Demo Street');
		fireEvent.blur(screen.getByTestId('address-street'));
		expect(screen.getByTestId('address-pair-error')).toHaveTextContent('Add your house or plot number');
	});
});
