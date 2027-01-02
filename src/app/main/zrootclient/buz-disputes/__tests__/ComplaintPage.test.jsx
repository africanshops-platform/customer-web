import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Page from '../DisputeDetailPage';
import { decisionOf, moneyOf, pillOf, stepsOf } from '../complaintModel';

let mockOne = {};
let mockList = {};
const mockSend = jest.fn();
const mockListHook = jest.fn(() => mockList);
jest.mock('app/configs/data/server-calls/auth/userapp/a_disputes/useDisputesRepo', () => ({
	useGetMyDisputeDetail: () => mockOne,
	useGetMyDisputes: (...a) => mockListHook(...a),
	useAddDisputeNote: () => ({ mutate: mockSend, isLoading: false })
}));
jest.mock('app/shared-components/loading', () => ({ PageSkeleton: () => null }));
jest.mock('@fuse/core/FusePageSimple/FusePageSimpleWithMargin', () => ({ __esModule: true, default: ({ header, content }) => <div>{header}{content}</div> }));
const complaint = (o = {}) => ({
	id: 'd1', subject: 'Damaged: Sugar 1kg Pack', stage: 'LOOKING', raisedBy: 'CUSTOMER', customerName: 'Ama Mensah', merchantName: 'Zenith Mart',
	createdAt: '2027-01-01T21:10:00Z', lookingSince: '2027-01-01T21:34:00Z', decidedAt: null, canReply: true, itemFailed: false, resolutionNote: null,
	item: { id: 'i1', orderId: 'o1', orderCode: 'FA17D086', name: 'Sugar 1kg Pack', image: null, quantity: 1, goodsKobo: 139600, deliveredAt: '2027-01-01T19:51:00Z', refundedAt: null, held: true, cashOut: null },
	deliveryPhotos: [{ id: 'p1', url: 'https://x/one.jpg', kind: 'ITEM', takenAt: '2027-01-01T19:51:00Z' }],
	photos: [{ id: 'p2', url: 'https://x/two.jpg', addedAt: '2027-01-01T21:10:00Z' }],
	messages: [
		{ id: 'm1', kind: 'MESSAGE', from: 'BUYER', name: 'Ama Mensah', text: 'The pack is torn', at: '2027-01-01T21:10:00Z' },
		{ id: 'm2', kind: 'LOOKING', from: 'SUPPORT', name: 'AfricanShops support', text: null, at: '2027-01-01T21:34:00Z' },
		{ id: 'm3', kind: 'MESSAGE', from: 'SELLER', name: 'Zenith Mart', text: 'It was sealed', at: '2027-01-01T22:02:00Z' }
	],
	...o
});
const draw = (c, rest = {}) => {
	mockOne = { data: c ? { data: c } : undefined, isLoading: false, isError: !c, refetch: jest.fn(), ...rest };
	mockList = { data: { data: { items: [{ ...complaint(), item: undefined, itemName: 'Sugar 1kg Pack', image: null }], total: 1, openCount: 2, decidedCount: 1 } } };
	return render(
		<MemoryRouter initialEntries={['/disputes/user/my-disputes/d1/view']}>
			<Routes><Route path="/disputes/user/my-disputes/:disputeId/view" element={<Page />} /></Routes>
		</MemoryRouter>
	);
};
beforeEach(() => jest.clearAllMocks());

it('shows the item, both sets of photos, the words of each side and the money', () => {
	draw(complaint());
	expect(screen.getAllByText('Support is looking').length).toBeGreaterThan(1);
	expect(screen.getByAltText('At delivery, photo 1')).toHaveAttribute('src', 'https://x/one.jpg');
	expect(screen.getByAltText('From the buyer, photo 1')).toHaveAttribute('src', 'https://x/two.jpg');
	expect(screen.getByText('It was sealed')).toBeInTheDocument();
	expect(within(screen.getByTestId('money')).getByText('₦1,396.00')).toBeInTheDocument();
	expect(within(screen.getByTestId('money')).getByText('Held safely')).toBeInTheDocument();
	expect(screen.getByRole('tab', { name: /Open/ })).toHaveTextContent('2');
});

it('sends a message, and not an empty one', () => {
	draw(complaint());
	expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
	fireEvent.change(screen.getByLabelText('Your message'), { target: { value: '  I can wait  ' } });
	fireEvent.click(screen.getByRole('button', { name: 'Send' }));
	expect(mockSend.mock.calls[0][0]).toEqual({ disputeId: 'd1', note: 'I can wait' });
});

it('decided: the reason is on top, the reply box is gone, and the list opens on Decided', () => {
	draw(complaint({ stage: 'FOR_SELLER', canReply: false, decidedAt: '2027-01-02T08:00:00Z', resolutionNote: 'The pack was replaced' }));
	expect(screen.getByTestId('decision')).toHaveTextContent('Support wrote: The pack was replaced');
	expect(screen.queryByLabelText('Your message')).toBeNull();
	expect(mockListHook).toHaveBeenLastCalledWith(expect.objectContaining({ group: 'decided' }), expect.anything());
});

it('says so when the item, the photos or the whole complaint cannot be read, and hides nothing', () => {
	draw(complaint({ item: null, itemFailed: true, deliveryPhotos: [] }));
	expect(screen.getByTestId('money')).toHaveTextContent('We could not load the item just now');
	expect(screen.getByText('We could not load these just now. They are safe.')).toBeInTheDocument();
	expect(screen.getByText('The pack is torn')).toBeInTheDocument();
	draw(null);
	expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
});

it('says "Refunded" only when it was, and never promises the seller money that went back', () => {
	expect(pillOf('REFUND_SENT').label).toBe('Refund on its way');
	expect(decisionOf(complaint({ stage: 'REFUND_SENT' }), 'BUYER').title).toBe('Decided for you');
	expect(decisionOf(complaint({ stage: 'REFUNDED' }), 'BUYER').title).toBe('You are refunded');
	expect(moneyOf(complaint({ stage: 'REFUNDED' }), 'SELLER').amount).toBeNull();
});

it('steps: what is over, what is happening, what is next', () => {
	expect(stepsOf(complaint()).map((s) => s.mark)).toEqual(['done', 'done', 'now', 'next']);
	expect(stepsOf(complaint({ stage: 'WAITING', lookingSince: null }))[2].title).toBe('Waiting for support');
	expect(stepsOf(complaint({ stage: 'NO_CHANGE', lookingSince: null })).map((s) => s.title)).toEqual(['Delivered', 'Problem reported', 'Support decided']);
});
