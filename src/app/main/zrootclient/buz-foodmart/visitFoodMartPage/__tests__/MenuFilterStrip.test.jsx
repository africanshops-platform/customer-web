import { fireEvent, render, screen } from '@testing-library/react';
import MenuFilterStrip, { MENU_FILTER_DEFAULTS, menuApiFiltersFrom } from '../shared-components/MenuFilterStrip';

describe('dish filters (reg-183)', () => {
	it('sends only what is set', () => {
		expect(menuApiFiltersFrom(MENU_FILTER_DEFAULTS)).toEqual({});
		expect(menuApiFiltersFrom({ cat: 'Drinks', fm: 'READY', avail: '1', msort: 'price_asc' })).toEqual({
			category: 'Drinks', fulfillmentMode: 'READY', availableOnly: 'true', sort: 'price_asc'
		});
	});

	it('chips write to the address filters; tapping the chosen category again clears it', () => {
		const onChange = jest.fn();
		const { rerender } = render(<MenuFilterStrip values={MENU_FILTER_DEFAULTS} onChange={onChange} onClear={jest.fn()} categories={['Main Course', 'Drinks']} total={9} />);
		fireEvent.click(screen.getByText('Drinks'));
		expect(onChange).toHaveBeenCalledWith({ cat: 'Drinks' });
		fireEvent.click(screen.getByText('Ready now'));
		expect(onChange).toHaveBeenCalledWith({ fm: 'READY' });
		fireEvent.click(screen.getByLabelText('Available only'));
		expect(onChange).toHaveBeenCalledWith({ avail: '1' });
		rerender(<MenuFilterStrip values={{ ...MENU_FILTER_DEFAULTS, cat: 'Drinks' }} onChange={onChange} onClear={jest.fn()} categories={['Main Course', 'Drinks']} total={2} />);
		fireEvent.click(screen.getByText('Drinks'));
		expect(onChange).toHaveBeenLastCalledWith({ cat: '' });
	});

	it('shows the count, and Clear only when something is active', () => {
		const onClear = jest.fn();
		const { rerender } = render(<MenuFilterStrip values={MENU_FILTER_DEFAULTS} onChange={jest.fn()} onClear={onClear} total={1} activeCount={0} />);
		expect(screen.getByText('1 dish')).toBeInTheDocument();
		expect(screen.queryByText(/Clear filters/)).toBeNull();
		rerender(<MenuFilterStrip values={{ ...MENU_FILTER_DEFAULTS, fm: 'READY' }} onChange={jest.fn()} onClear={onClear} total={4} activeCount={1} />);
		fireEvent.click(screen.getByText('Clear filters (1)'));
		expect(onClear).toHaveBeenCalled();
	});
});
