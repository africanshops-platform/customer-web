import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import StayPage from '../../buz-bookings/user-reservations/userReservationDetailPage/UserReservationDetailWithSidebarsContentScrollPage';
import FoodPage from '../../buz-foodmart/foodmartOrderDetailPage/FoodmartOrderDetailWithSidebarsContentScrollPage';
import { ACTIVITY } from '../ActivitySidebar';
import GoodsPage from '../../buz-marketplace/shops/marketplaceOrderDetailPage/MarketplaceOrderDetailWithSidebarsContentScrollPage';

const mockCancel = jest.fn();
let mockFood;
const mockCancelFood = jest.fn();
const mockConfirm = jest.fn();
jest.mock('app/shared-components/confirm', () => ({ ...jest.requireActual('app/shared-components/confirm'), confirm: (...a) => mockConfirm(...a) }));
jest.mock('app/configs/data/server-calls/auth/userapp/a_foodmart/useFoodMartsRepo', () => ({
	useGetAuthUserFoodOrdersAndItems: () => ({ data: { data: { rcs_order: mockFood } } }),
	useGetMartMenu: () => ({}),
	useReissueFoodDeliveryCode: () => ({}),
	useCancelMyFoodOrder: () => ({ mutate: mockCancelFood })
}));
jest.mock('../../buz-foodmart/components/FoodOrderTracker', () => () => null);
jest.mock('../../buz-foodmart/components/DeliveryPartnerCard', () => () => null);
jest.mock('../../buz-foodmart/foodmartOrderDetailPage/ChatWidget', () => () => null);
jest.mock('../../buz-foodmart/foodmartOrderDetailPage/shared-components/DemoSidebarRight', () => () => null);
const mockCancelStay = jest.fn();
let mockStay;
jest.mock('app/configs/data/server-calls/auth/userapp/a_bookings/use-reservations', () => ({
	useGetUserSingleTrip: () => ({ data: { data: { reservation: mockStay } } }),
	useCancelUserReservation: () => ({ mutate: mockCancelStay })
}));
jest.mock('src/app/utils/stayDates', () => ({ formatStayDay: (d) => String(d) }));
jest.mock('../../buz-bookings/user-reservations/StayCodesCard', () => () => <div>stay codes</div>);
jest.mock('../../buz-bookings/user-reservations/userReservationDetailPage/shared-components/PropertyChatDialog', () => () => null);
jest.mock('../../buz-bookings/user-reservations/userReservationDetailPage/shared-components/DemoSidebarRight', () => () => null);
let mockOrder;
jest.mock('app/configs/data/server-calls/auth/userapp/a_marketplace/useProductsRepo', () => ({
	useGetAuthUserOrderItems: () => ({ data: { data: { order: mockOrder } } }),
	useCancleOrderItem: () => ({ mutate: mockCancel }),
	useRequestRefundOnOrderItem: () => ({ mutate: jest.fn() })
}));
let mockProof = {};
const mockAnswer = jest.fn();
const mockAllow = jest.fn();
jest.mock('app/configs/data/server-calls/auth/userapp/a_marketplace/useDeliveryProof', () => ({
	useDeliveryProof: () => mockProof,
	useAnswerDeliveryProof: () => ({ mutate: mockAnswer }),
	useAllowBuyerPhoto: () => ({ mutate: mockAllow })
}));
jest.mock('src/app/main/zrootclient/buz-disputes/ReportGoodsDialog', () => () => null);
jest.mock('app/configs/data/client/RepositoryAuthClient', () => ({}));
jest.mock('app/configs/data/client/RepositoryClient', () => ({}));
jest.mock('react-query', () => ({ useQuery: () => ({ data: undefined }) }));
jest.mock('app/store/hooks', () => ({ useAppSelector: () => ({ name: 'Ada Obi' }) }));
jest.mock('src/app/auth/user/store/userSlice', () => ({ selectUser: () => null }));
jest.mock('@fuse/hooks/useThemeMediaQuery', () => () => false);
jest.mock('@fuse/core/FusePageSimple/FusePageSimpleWithMargin', () => (props) => <div>{props.content}</div>);
jest.mock('@mui/material/styles', () => ({ ...jest.requireActual('@mui/material/styles'), styled: (C) => () => C }));
jest.mock('src/app/main/vendors-shop/PosUtils', () => ({ formatCurrency: (n) => String(n) }));
jest.mock('src/app/main/zrootclient/buz-disputes/RaiseDisputeDialog', () => () => null);
jest.mock('src/app/main/zrootclient/shared/paymentSummary', () => ({ paymentSummary: () => ({ gatewayFeeNaira: 150, chargedNaira: 10150 }) }));
jest.mock('../../buz-marketplace/shops/marketplaceOrderDetailPage/OrderRouteMap', () => () => null);
jest.mock('../../buz-marketplace/components/DeliveryCodeCard', () => ({ DeliveryCodePanel: () => <div>delivery code</div> }));

const open = () =>
	render(
		<MemoryRouter initialEntries={['/o/1']}>
			<Routes>
				<Route path="/o/:orderId" element={<GoodsPage />} />
			</Routes>
		</MemoryRouter>
	);

describe('Order page names', () => {
	it('every order page names a list that exists', () => {
		const fs = require('fs');
		const files = [
			'buz-marketplace/shops/marketplaceOrderDetailPage/MarketplaceOrderDetailWithSidebarsContentScrollPage.jsx',
			'buz-foodmart/foodmartOrderDetailPage/FoodmartOrderDetailWithSidebarsContentScrollPage.jsx',
			'buz-bookings/user-reservations/userReservationDetailPage/UserReservationDetailWithSidebarsContentScrollPage.jsx',
			'buz-engineering/bookings/BookingDetailPage.jsx'
		];
		files.forEach((f) => {
			const used = fs.readFileSync(`${__dirname}/../../${f}`, 'utf8').match(/<OrderShell\s+kind="(\w+)"/g);
			used.forEach((u) => expect(ACTIVITY.map((a) => a.kind)).toContain(u.split('"')[1]));
		});
	});
});

describe('Photos at delivery (reg-431)', () => {
	const photo = { id: 'p1', url: 'https://x/p1', kind: 'ITEM', orderItemId: 'i1', itemName: 'Rice 50kg', takenAt: '2027-01-01T13:32:00Z' };
	const base = { id: 'abcdef123456', createdAt: '2026-12-01', totalPrice: 10000, orderItems: [{ id: 'i1', name: 'Rice 50kg', price: 5000, quantity: 2 }] };
	afterEach(() => {
		mockProof = {};
	});

	it('at the door: the buyer sees the photo, answers, and is in no photo unless they turn it on', () => {
		mockOrder = base;
		mockProof = { data: { photos: [photo], takenBy: 'RIDER', buyerPhotoAllowed: false } };
		open();
		expect(screen.getByText(/Your rider is at the door/)).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Looks good' }));
		expect(mockAnswer).toHaveBeenCalledWith('GOOD');
		const toggle = screen.getByLabelText('Put me in a photo too');
		expect(toggle).not.toBeChecked();
		fireEvent.click(toggle);
		expect(mockAllow).toHaveBeenCalledWith(true);
	});

	it('after delivery a failed read stays on the page and can be tried again', () => {
		mockOrder = { ...base, isDelivered: true };
		mockProof = { isError: true, refetch: jest.fn() };
		open();
		expect(screen.getByText(/Photos at delivery/)).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
		expect(mockProof.refetch).toHaveBeenCalled();
	});
});

describe('Goods order page', () => {
	beforeEach(() => {
		mockOrder = { id: 'abcdef123456', createdAt: '2026-12-01', totalPrice: 10000, orderItems: [{ id: 'i1', name: 'Rice 50kg', price: 5000, quantity: 2 }] };
	});

	it('shows the delivery code, one Transaction fee line, and cancels an item only after confirming', () => {
		open();
		expect(screen.getByText('delivery code')).toBeInTheDocument();
		expect(screen.getByTestId('order-gateway-fee')).toHaveTextContent('Transaction fee₦150');
		expect(screen.getByTestId('order-total-paid')).toHaveTextContent('₦10150');
		expect(screen.queryByText('Report an issue')).toBeNull();
		fireEvent.click(screen.getByRole('button', { name: 'Cancel item' }));
		expect(mockCancel).not.toHaveBeenCalled();
		fireEvent.click(screen.getByRole('button', { name: /Yes, Cancel Item/ }));
		expect(mockCancel).toHaveBeenCalledWith('i1');
	});

	it('offers a problem report only inside the window after delivery', () => {
		mockOrder = { ...mockOrder, isPacked: true, isShipped: true, isDelivered: true, complaintWindowEndsAt: new Date(Date.now() - 1000).toISOString() };
		open();
		expect(screen.getByTestId('complaint-window-closed')).toBeInTheDocument();
		// the item follows its delivered order, never "Processing"
		expect(screen.getByText('✓ Delivered')).toBeInTheDocument();
		expect(screen.queryByText('Processing')).toBeNull();
		expect(screen.queryByRole('button', { name: 'Report an issue' })).toBeNull();
		expect(screen.queryByRole('button', { name: 'Cancel item' })).toBeNull();
	});
});

describe('Stay page', () => {
	it('shows the booked stay and cancels only after the customer confirms', async () => {
		mockStay = { id: 'r1', bookingPropertyName: 'Rooms Sunnyside', totalPrice: 14000, startDate: new Date(Date.now() + 10 * 86400000).toISOString() };
		mockConfirm.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
		render(
			<MemoryRouter>
				<StayPage />
			</MemoryRouter>
		);
		expect(screen.getByText('Rooms Sunnyside')).toBeInTheDocument();
		expect(screen.getByText('stay codes')).toBeInTheDocument();
		const button = screen.getByRole('button', { name: 'Cancel this reservation' });
		fireEvent.click(button);
		await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
		expect(mockCancelStay).not.toHaveBeenCalled();
		fireEvent.click(button);
		await waitFor(() => expect(mockCancelStay).toHaveBeenCalledWith({ reservationId: 'r1', isPaid: false }));
	});
});

describe('Stay page, paid booking (reg-166)', () => {
	it('a paid stay more than 48 hours away cancels through the paid route flag and says what is refunded', async () => {
		mockStay = { id: 'r2', isPaid: true, bookingPropertyName: 'Sunnyvale', totalPrice: 66000, startDate: new Date(Date.now() + 10 * 86400000).toISOString() };
		mockConfirm.mockResolvedValueOnce(true);
		render(
			<MemoryRouter>
				<StayPage />
			</MemoryRouter>
		);
		fireEvent.click(screen.getByRole('button', { name: 'Cancel this reservation' }));
		await waitFor(() => expect(mockCancelStay).toHaveBeenCalledWith({ reservationId: 'r2', isPaid: true }));
		expect(JSON.stringify(mockConfirm.mock.calls.at(-1))).toMatch(/stay price and the VAT will be refunded.*not refunded/i);
	});

	it('inside 48 hours there is no cancel button and the page says why', () => {
		mockStay = { id: 'r3', isPaid: true, bookingPropertyName: 'Sunnyvale', totalPrice: 66000, startDate: new Date(Date.now() + 1 * 86400000).toISOString() };
		render(
			<MemoryRouter>
				<StayPage />
			</MemoryRouter>
		);
		expect(screen.queryByRole('button', { name: 'Cancel this reservation' })).not.toBeInTheDocument();
		expect(screen.getByText(/closes 48 hours before check-in/i)).toBeInTheDocument();
	});
});

describe('Food order page', () => {
	it('cancels only after the customer confirms, and not once sent out', () => {
		mockFood = { id: 'f1', isPaid: true, orderType: 'PICKUP', totalPrice: 10000, foodOrderItems: [] };
		const page = (
			<MemoryRouter>
				<FoodPage />
			</MemoryRouter>
		);
		const { unmount } = render(page);
		fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
		expect(screen.getByText(/transaction fee is not refunded/i)).toBeInTheDocument();
		expect(mockCancelFood).not.toHaveBeenCalled();
		fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel order' }));
		expect(mockCancelFood.mock.calls[0][0]).toBe('f1');
		unmount();
		mockFood = { ...mockFood, isShipped: true };
		render(page);
		expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull();
	});

	it('marks every item delivered when the order is delivered', () => {
		mockFood = { id: 'f1', isPaid: true, isDelivered: true, orderType: 'PICKUP', totalPrice: 10000, foodOrderItems: [{ id: 'a', name: 'Parfait', price: 5000, quantity: 1 }, { id: 'b', name: 'Sharwama', price: 5000, quantity: 1 }] };
		render(
			<MemoryRouter>
				<FoodPage />
			</MemoryRouter>
		);
		expect(screen.getAllByText('✓ Delivered')).toHaveLength(2);
		expect(screen.queryByText('Processing')).toBeNull();
	});
});
