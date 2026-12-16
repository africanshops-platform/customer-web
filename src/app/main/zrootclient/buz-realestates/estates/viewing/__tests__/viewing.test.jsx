import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as repo from '../../../../../../configs/data/server-calls/auth/userapp/a_estates/useViewingRepo';
import EstateViewingPanel from '../EstateViewingPanel';
import EstateViewings from '../EstateViewings';
import { monthCells } from '../OpenTimePicker';

jest.mock('../../../../../../configs/data/server-calls/auth/userapp/a_estates/useViewingRepo');
jest.mock('react-redux', () => ({ useSelector: (select) => select() }));
jest.mock('src/app/auth/user/store/userSlice', () => ({ selectUser: () => ({ name: 'Ada', email: 'ada@example.com' }), selectIsUserGuest: () => false }), { virtual: true });

const estate = { id: 'e1', slug: 'hilltop', name: 'Hilltop' };
const days = [{ date: '2099-12-30', slots: [{ time: '10:00', label: '10:00 AM - 11:00 AM', left: 2, tour: false }, { time: '11:00', label: '11:00 AM - 12:00 PM', left: 0, tour: false }] }];
const show = (node) => render(<MemoryRouter>{node}</MemoryRouter>);

beforeEach(() => {
	repo.useOpenViewingTimes.mockReturnValue({ data: { data: { hasCalendar: true, days } } });
	repo.useMyEstateViewings.mockReturnValue({ data: { data: { viewings: [] } } });
	repo.useCancelEstateViewing.mockReturnValue({ mutate: jest.fn() });
});

it('lays a month out Monday first', () => {
	// 1 December 2099 is a Tuesday
	expect(monthCells('2099-12').slice(0, 2)).toEqual([null, '2099-12-01']);
});

it('books only an open time, with a phone number', () => {
	const mutate = jest.fn();
	repo.useBookEstateViewing.mockReturnValue({ mutate });
	show(<EstateViewingPanel estate={estate} />);
	fireEvent.click(screen.getByTestId('estate-book-viewing'));
	fireEvent.click(screen.getByRole('button', { name: 'Wed 30 Dec' }));
	expect(screen.getByRole('button', { name: '11:00 full' })).toBeDisabled();
	fireEvent.click(screen.getByRole('button', { name: '10:00' }));
	fireEvent.change(screen.getByLabelText('Contact phone'), { target: { value: '08000000000' } });
	fireEvent.click(screen.getByRole('button', { name: 'Book 10:00, Wed 30 Dec' }));
	expect(mutate.mock.calls[0][0]).toMatchObject({ estateId: 'e1', date: '2099-12-30', time: '10:00', phone: '08000000000' });
});

it('offers nothing when the company set no calendar', () => {
	repo.useOpenViewingTimes.mockReturnValue({ data: { data: { hasCalendar: false, days: [] } } });
	repo.useBookEstateViewing.mockReturnValue({ mutate: jest.fn() });
	show(<EstateViewingPanel estate={estate} />);
	expect(screen.queryByTestId('estate-book-viewing')).not.toBeInTheDocument();
});

it('lists my estate viewings and cancels one', () => {
	const mutate = jest.fn();
	repo.useCancelEstateViewing.mockReturnValue({ mutate });
	repo.useMyEstateViewings.mockReturnValue({ data: { data: { viewings: [{ id: 'v1', estateName: 'Hilltop', estateSlug: 'hilltop', date: '2099-12-30', time: '10:00', status: 'PENDING' }] } } });
	show(<EstateViewings />);
	fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
	expect(mutate).toHaveBeenCalledWith('v1');
});
