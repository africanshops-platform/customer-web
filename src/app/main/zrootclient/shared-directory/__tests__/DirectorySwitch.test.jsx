import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DirectorySwitch from '../DirectorySwitch';

jest.mock('app/configs/data/client/RepositoryClient', () => ({}));
jest.mock('react-query', () => ({ useInfiniteQuery: () => ({ data: undefined }) }));

describe('DirectorySwitch', () => {
	it('opens on the side and name kept in the address, as after a reload', () => {
		render(
			<MemoryRouter initialEntries={['/marketplace/shop?view=shops&find=mama']}>
				<DirectorySwitch itemsLabel="Items" markets>
					<p>the list</p>
				</DirectorySwitch>
			</MemoryRouter>
		);
		expect(screen.getByRole('tab', { name: /Merchants/ })).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByLabelText('Find by name')).toHaveValue('mama');
		expect(screen.queryByText('the list')).toBeNull();
	});
});
