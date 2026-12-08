import { fireEvent, render, screen } from '@testing-library/react';
import { apiFiltersFrom } from '../foodFilters';
import FoodMartFilterList from '../shared-components/FoodMartFilterList';

jest.mock('app/configs/data/server-calls/countries/useCountries', () => ({ __esModule: true, default: () => ({ data: { data: { countries: [] } } }) }));
jest.mock('app/configs/data/client/RepositoryClient', () => ({
	getDistrictsByLgaId: jest.fn(() => Promise.resolve({ data: { districts: [] } })),
	getLgasByStateId: jest.fn(() => Promise.resolve({ data: { lgas: [] } })),
	getStateByCountryId: jest.fn(() => Promise.resolve({ data: { states: [] } }))
}));

const EMPTY = { q: '', title: '', address: '', category: '', mode: '', country: '', state: '', lga: '', district: '', open: '', rating: '', sort: 'new' };

describe('restaurant filters (reg-183)', () => {
	it('sends only what is set, never an empty or "undefined" value', () => {
		expect(apiFiltersFrom(EMPTY)).toEqual({});
		expect(apiFiltersFrom({ ...EMPTY, q: 'suya', mode: 'SPOT', open: '1', rating: '4', sort: 'top', district: 'd1' })).toEqual({
			title: 'suya', operationMode: 'SPOT', openNow: 'true', minRating: '4', sort: 'top', foodDistrict: 'd1'
		});
	});

	it('the name field wins over the home-page search word', () => {
		expect(apiFiltersFrom({ ...EMPTY, q: 'home', title: 'typed' }).title).toBe('typed');
	});

	it('shows the restored values and counts them on Clear', () => {
		render(<FoodMartFilterList values={{ ...EMPTY, mode: 'CLUB', open: '1', sort: 'top' }} onChange={jest.fn()} onClear={jest.fn()} activeCount={3} />);
		expect(screen.getByText('Clear Filters (3)')).toBeInTheDocument();
		expect(screen.getByLabelText('Open now')).toBeChecked();
	});

	it('Open now writes to the address filters; Clear calls onClear', () => {
		const onChange = jest.fn();
		const onClear = jest.fn();
		render(<FoodMartFilterList values={EMPTY} onChange={onChange} onClear={onClear} activeCount={0} />);
		fireEvent.click(screen.getByLabelText('Open now'));
		expect(onChange).toHaveBeenCalledWith({ open: '1' });
		fireEvent.click(screen.getByText('Clear Filters'));
		expect(onClear).toHaveBeenCalled();
	});

	it('a restore from the address does not clear its children (only a person choosing does)', () => {
		const onChange = jest.fn();
		render(<FoodMartFilterList values={{ ...EMPTY, country: 'c1', state: 's1', lga: 'l1' }} onChange={onChange} onClear={jest.fn()} activeCount={3} />);
		expect(onChange).not.toHaveBeenCalled();
	});
});
