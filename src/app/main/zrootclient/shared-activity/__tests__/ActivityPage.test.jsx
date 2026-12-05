import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ActivityPage from '../ActivityPage';

jest.mock('app/configs/data/client/RepositoryAuthClient', () => ({}));
jest.mock('app/configs/data/client/RepositoryClient', () => ({}));
jest.mock('react-query', () => ({ useQuery: () => ({ data: undefined }) }));
jest.mock('app/store/hooks', () => ({ useAppSelector: () => ({ name: 'Ada Obi' }) }));
jest.mock('src/app/auth/user/store/userSlice', () => ({ selectUser: () => null }));
jest.mock('@fuse/hooks/useThemeMediaQuery', () => () => false);
jest.mock('@fuse/core/FusePageSimple/FusePageSimpleWithMargin', () => (props) => (
	<div>
		{props.header}
		{props.leftSidebarContent}
		{props.content}
	</div>
));
jest.mock('@mui/material/styles', () => ({ ...jest.requireActual('@mui/material/styles'), styled: (C) => () => C }));
jest.mock('app/shared-components/sealed/SealedDetailDrawer', () => () => null);

const cards = [
	{ key: 'a', group: 'open', title: 'Cooler Box', sub: 'Order R1', price: '₦1', state: 'Packed', tone: 'blue', steps: ['Paid', 'Packed'], done: 2, to: '/x', help: { type: 'GOODS', id: 'a' } },
	{ key: 'b', group: 'done', title: 'Knife Set', sub: '', price: '₦2', state: 'Completed', tone: 'green' }
];
const open = (entry) =>
	render(
		<MemoryRouter initialEntries={[entry]}>
			<ActivityPage kind="goods" noun="order" cards={cards} browse={{ to: '/s', label: 'Browse' }} />
		</MemoryRouter>
	);

describe('My activity', () => {
	it('greets, lists what is in progress with Get help, and switches tab', () => {
		open('/marketplace/user/orders');
		expect(screen.getByText('Hello, Ada 👋')).toBeInTheDocument();
		expect(screen.getByText('1 order in progress')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /Get help/ })).toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: /To pay/ })).toBeNull();
		fireEvent.click(screen.getByRole('tab', { name: /Completed/ }));
		expect(screen.getByText('Knife Set')).toBeInTheDocument();
		expect(screen.queryByText('Cooler Box')).toBeNull();
	});

	it('opens on the tab and search kept in the address', () => {
		open('/marketplace/user/orders?tab=done&find=zzz');
		expect(screen.getByRole('tab', { name: /Completed/ })).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByLabelText('Find')).toHaveValue('zzz');
		expect(screen.queryByText('Knife Set')).toBeNull();
	});
});

describe('My activity while loading', () => {
	it('shows the approved page skeleton instead of a blank page', () => {
		render(
			<MemoryRouter>
				<ActivityPage kind="goods" noun="order" cards={[]} isLoading browse={{ to: '/s', label: 'Browse' }} />
			</MemoryRouter>
		);
		expect(screen.getAllByText('Loading your orders').length).toBeGreaterThan(0);
		expect(screen.queryByText(/No orders here/)).toBeNull();
	});
});
