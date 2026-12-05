import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import HelpPage from '../HelpPage';

jest.mock('app/configs/data/client/RepositoryAuthClient', () => ({}));
jest.mock('@fuse/hooks/useThemeMediaQuery', () => () => false);
jest.mock('@fuse/core/FusePageSimple/FusePageSimpleWithMargin', () => (props) => (
	<div>
		{props.header}
		{props.content}
		{props.rightSidebarContent}
	</div>
));
jest.mock('app/store/hooks', () => ({ useAppSelector: () => ({ name: 'Ada Obi' }) }));
jest.mock('src/app/auth/user/store/userSlice', () => ({ selectUser: () => null }));
jest.mock('@mui/material/styles', () => ({ styled: (C) => () => C }));

const tickets = {
	'help-mine': { data: { items: [{ id: 't1', subject: 'Item missing', status: 'IN_PROGRESS', relatedLabel: 'Order R1' }] } },
	'help-ticket': {
		data: { subject: 'Item missing', status: 'OPEN', relatedItemNames: ['Cooler'], messages: [{ id: 'm', senderType: 'ADMIN', body: 'We are on it', createdAt: '2026-12-05' }] }
	}
};
jest.mock('react-query', () => ({
	useQuery: (key) => ({ data: tickets[Array.isArray(key) ? key[0] : key], isSuccess: true }),
	useMutation: () => ({ mutate: jest.fn() }),
	useQueryClient: () => ({})
}));

const open = (entry) =>
	render(
		<MemoryRouter initialEntries={[entry]}>
			<Routes>
				<Route path="help/new" element={<HelpPage />} />
				<Route path="help/:ticketId" element={<HelpPage />} />
			</Routes>
		</MemoryRouter>
	);

describe('HelpPage', () => {
	it('asks what is wrong, offers the order items, and waits for a topic and words', () => {
		open({ pathname: '/help/new', search: '?type=GOODS&id=o1', state: { items: [{ id: 'i1', name: 'Cooler' }] } });
		expect(screen.getByLabelText('Cooler')).not.toBeChecked();
		expect(screen.getByRole('button', { name: 'Send request' })).toBeDisabled();
		fireEvent.click(screen.getByRole('button', { name: /Item missing/, pressed: false }));
		fireEvent.change(screen.getByLabelText('Describe what happened'), { target: { value: 'gone' } });
		expect(screen.getByRole('button', { name: 'Send request' })).toBeEnabled();
	});

	it('shows a conversation and my requests', () => {
		open('/help/t1');
		expect(screen.getByText('We are on it')).toBeInTheDocument();
		expect(screen.getByText('Order R1')).toBeInTheDocument();
		expect(screen.getByText('We are looking')).toBeInTheDocument();
	});
});
