import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AgroMapPage from '../AgroMapPage';
import AgroProducerPage from '../AgroProducerPage';
import agroPagesConfig from '../agroPagesConfig';

const mockFollow = jest.fn();
let mockRegions;
let mockList;
let mockOne;
let mockFollowing;
let mockUser;
let mockGps;
jest.mock('app/configs/data/server-calls/agro/useAgroMapRepo', () => ({
	useAgroRegions: () => mockRegions,
	useAgroProducers: () => mockList,
	useAgroProducer: () => mockOne,
	useAgroFollowing: () => mockFollowing,
	useFollowProducer: () => ({ mutate: mockFollow })
}));
jest.mock('app/store/hooks', () => ({ useAppSelector: () => mockUser }));
jest.mock('src/app/auth/user/store/userSlice', () => ({ selectUser: () => null }));
jest.mock('../../shared-near/useUserLocation', () => ({ __esModule: true, default: () => mockGps }));
jest.mock('../AgroMap', () => ({ __esModule: true, default: ({ regions }) => <div data-testid="map">{regions.length}</div> }));
jest.mock('app/shared-components/infinite/InfiniteList', () => ({ __esModule: true, default: () => null }));

const farm = (over) => ({ id: 'f1', name: 'Gidan Gona Farm', kind: 'FARM', exact: null, description: null, coverImage: null, region: { id: 'kd', name: 'Kaduna', lat: 10, lng: 7, distanceKm: null }, countryName: 'Nigeria', districtName: 'Zaria', produce: [{ slug: 'maize', name: 'Maize', category: 'CEREAL', status: 'IN_STORE', readyMonth: null, expectedKg: 18000, step: 5 }], ...over });
const regions = { level: 'country', label: 'Country', trail: [], crops: [{ slug: 'maize', name: 'Maize', category: 'CEREAL' }], regions: [{ id: 'ng', name: 'Nigeria', lat: 9, lng: 8, distanceKm: null, country: 'ng', producers: 1, produce: [{ slug: 'maize', name: 'Maize', category: 'CEREAL', producers: 1, expectedKg: 18000 }] }] };

beforeEach(() => {
	mockFollow.mockClear();
	mockRegions = { data: regions, refetch: jest.fn() };
	mockList = { data: { pages: [{ items: [farm()], total: 1, nextCursor: null }] }, refetch: jest.fn() };
	mockFollowing = { data: { ids: [], items: [] } };
	mockUser = { email: 'demo@example.com' };
	mockGps = { status: 'idle', position: null, refresh: jest.fn() };
});
const open = (at = '/agroterra') => render(
	<MemoryRouter initialEntries={[at]}>
		<Routes>
			<Route path="/agroterra" element={<AgroMapPage />} />
			<Route path="/agroterra/:producerId" element={<AgroProducerPage />} />
			<Route path="/sign-in" element={<p>sign in page</p>} />
		</Routes>
	</MemoryRouter>
);

test('guests may open the map', () => expect(agroPagesConfig.auth).toBeNull());

test('the map, the region and the farms are shown, and guide price is greyed, not gone', () => {
	open();
	expect(screen.getByText('1 farm or mine in Africa')).toBeInTheDocument();
	expect(screen.getByRole('heading', { name: 'Gidan Gona Farm' })).toBeInTheDocument();
	expect(screen.getByText('18 tonnes · In store now')).toBeInTheDocument();
	expect(screen.getByRole('button', { name: 'Guide price: coming' })).toBeDisabled();
});

test('when the server fails, the page, the map and the filters stay, with a way to try again', () => {
	mockRegions = { isError: true, refetch: jest.fn() };
	mockList = { isError: true, refetch: jest.fn() };
	open();
	expect(screen.getByTestId('map')).toBeInTheDocument();
	expect(screen.getByText('Ready by')).toBeInTheDocument();
	expect(screen.getByText(/The map could not be loaded/)).toBeInTheDocument();
	screen.getAllByRole('button', { name: 'Try again' }).forEach((b) => fireEvent.click(b));
	expect(mockRegions.refetch).toHaveBeenCalled();
	expect(mockList.refetch).toHaveBeenCalled();
});

test('a visitor who refuses location is told so and still sees all of Africa', () => {
	mockGps = { status: 'denied', position: null, refresh: jest.fn() };
	open('/agroterra?km=150');
	expect(screen.getByText(/We could not get your location/)).toBeInTheDocument();
	expect(screen.getByText('1 farm or mine in Africa')).toBeInTheDocument();
});

test('follow: a guest is sent to sign in, a buyer follows', () => {
	mockUser = {};
	const { unmount } = open();
	fireEvent.click(screen.getByRole('button', { name: 'Follow Gidan Gona Farm' }));
	expect(screen.getByText('sign in page')).toBeInTheDocument();
	expect(mockFollow).not.toHaveBeenCalled();
	unmount();
	mockUser = { email: 'demo@example.com' };
	open();
	fireEvent.click(screen.getByRole('button', { name: 'Follow Gidan Gona Farm' }));
	expect(mockFollow).toHaveBeenCalledWith({ id: 'f1', follow: true });
});

test('a farm shows its region only, unless the farmer chose the exact place', () => {
	mockOne = { data: farm() };
	const { unmount } = open('/agroterra/f1');
	expect(screen.getByText(/The farmer has not shown the exact place/)).toBeInTheDocument();
	expect(screen.getByRole('link', { name: 'Ask for a large quantity' })).toHaveAttribute('href', '/bulk-requests/user/new');
	unmount();
	mockOne = { data: farm({ kind: 'MINE', districtName: null, produce: [{ slug: 'tin', name: 'Tin', category: 'BASE_METAL', status: 'READY', readyMonth: null, expectedKg: null, step: 5 }] }) };
	open('/agroterra/f1');
	expect(screen.getByText(/We never show the exact place of a mine/)).toBeInTheDocument();
	expect(screen.getByText('Not given yet')).toBeInTheDocument();
});

test('a farm that left the map says so; a failed read offers a retry', () => {
	mockOne = { error: { response: { status: 404 } }, refetch: jest.fn() };
	const { unmount } = open('/agroterra/f1');
	expect(screen.getByText('This farm is not on the map now')).toBeInTheDocument();
	unmount();
	mockOne = { error: {}, refetch: jest.fn() };
	open('/agroterra/f1');
	fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
	expect(mockOne.refetch).toHaveBeenCalled();
});
