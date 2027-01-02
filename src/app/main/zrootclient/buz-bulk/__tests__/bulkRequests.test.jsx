import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AskForBulk from '../AskForBulk';
import MyBulkRequests from '../MyBulkRequests';
import { EMPTY, problemOf, stagesOf, toDto } from '../bulkModel';

const mockCreate = jest.fn();
const mockCancel = jest.fn();
const mockPretend = jest.fn();
let mockKyc;
let mockOne;
jest.mock('app/configs/data/server-calls/auth/userapp/a_bulk/useBulkRequestsRepo', () => ({
	useBulkGoods: () => ({ data: [{ key: 'yellow-maize', name: 'Yellow maize', unitKg: [50, 100], grades: [] }] }),
	useMyBulkRequests: () => ({ data: { pages: [{ data: [] }] } }),
	useMyBulkRequest: () => mockOne,
	useCreateBulkRequest: () => ({ mutate: mockCreate }),
	useCancelBulkRequest: () => ({ mutate: mockCancel }),
	usePretendPayBulkRequest: () => ({ mutate: mockPretend })
}));
jest.mock('app/configs/data/server-calls/auth/userapp/a_kyc/useKycRepo', () => ({ useGetKycStatus: () => mockKyc }));
jest.mock('../../shared-directory/places', () => ({ idOf: (x) => x.id, usePlaces: () => ({ states: [], lgas: [], markets: [] }) }));
jest.mock('app/shared-components/loading', () => ({ PageSkeleton: () => null, SectionSkeleton: () => null }));
jest.mock('app/shared-components/infinite/InfiniteList', () => ({ __esModule: true, default: () => null }));
jest.mock('@fuse/core/FusePageSimple/FusePageSimpleWithMargin', () => ({ __esModule: true, default: ({ header, content }) => <div>{header}{content}</div> }));

const FULL = { ...EMPTY, commodity: 'yellow-maize', quantity: '200', marketId: 'm1', marketName: 'Dawanau Market', deliverTo: 'Demo mill', all: false, acceptAtLeast: '150', limits: { moisture: '13', foreignMatter: '', brokenGrains: '4' }, unitPrice: '30000' };
const request = (over) => ({
	id: 'r1', code: 'BR2041', commodity: 'yellow-maize', commodityName: 'Yellow maize', unitKg: 50, quantity: 200, openQty: 140, minPart: 5, acceptAtLeast: 150, unitPrice: 30000, goodsTotal: 6000000,
	marketName: 'Dawanau Market', deliverTo: 'Demo mill', standard: { source: 'OWN', grade: null, limits: [{ key: 'moisture', max: 13 }], noLiveInsects: true, packing: null, cropYear: null, note: null },
	parts: [{ seller: 1, quantity: 40 }, { seller: 2, quantity: 20 }], status: 'OPEN', openDays: 14, closesAt: '2027-01-16T09:00:00Z', canCancel: false, paymentOpen: false, ...over
});
const ask = () => render(<MemoryRouter><AskForBulk /></MemoryRouter>);
const open = (r) => {
	mockOne = { data: r };
	render(<MemoryRouter initialEntries={['/v/r1']}><Routes><Route path="/v/:requestId" element={<MyBulkRequests />} /></Routes></MemoryRouter>);
};
const toCheck = () => ['Next: your standard', 'Next: price and date', 'Next: check your request'].forEach((name) => fireEvent.click(screen.getByRole('button', { name })));

beforeEach(() => {
	jest.clearAllMocks();
	sessionStorage.clear();
	mockKyc = { data: { kycStatus: 'FULLY_VERIFIED' } };
});

describe('asking for a large quantity (reg-329)', () => {
	it('does not go on until the step is filled, and says what is missing', () => {
		ask();
		expect(screen.getByRole('button', { name: 'Next: your standard' })).toBeDisabled();
		expect(screen.getByRole('status')).toHaveTextContent('Choose the goods.');
	});

	it('keeps what was typed, and sends it only after the last check', () => {
		sessionStorage.setItem('bulk-request-form', JSON.stringify(FULL));
		ask();
		toCheck();
		const save = screen.getByRole('button', { name: 'Save and go to payment' });
		expect(save).toBeDisabled();
		fireEvent.click(screen.getByRole('checkbox'));
		fireEvent.click(save);
		expect(mockCreate.mock.calls[0][0]).toMatchObject({ quantity: 200, acceptAtLeast: 150, unitPrice: 30000, minPart: 2, marketId: 'm1', standard: { source: 'OWN', limits: [{ key: 'moisture', max: 13 }, { key: 'brokenGrains', max: 4 }] } });
	});

	it('an unverified buyer sees why and where to go', () => {
		mockKyc = { data: { kycStatus: 'NONE' } };
		sessionStorage.setItem('bulk-request-form', JSON.stringify(FULL));
		ask();
		toCheck();
		fireEvent.click(screen.getByRole('checkbox'));
		expect(screen.getByRole('button', { name: 'Save and go to payment' })).toBeDisabled();
		expect(screen.getByRole('link', { name: 'Confirm who you are' })).toBeInTheDocument();
	});

	it('checks each step like the server', () => {
		[1, 2, 3].forEach((s) => expect(problemOf(s, FULL)).toBe(''));
		expect(problemOf(1, { ...FULL, acceptAtLeast: '201' })).toMatch('up to 200 bags');
		expect(problemOf(2, { ...FULL, limits: { ...FULL.limits, moisture: '0' } })).toMatch('moisture');
		expect(problemOf(3, { ...FULL, minPart: '1' })).toMatch('2 to 200 bags');
		expect(problemOf(3, { ...FULL, quantity: '100000' })).toMatch('too large');
		expect(toDto({ ...FULL, all: true }).acceptAtLeast).toBe(200);
	});
});

describe('watching it fill', () => {
	it('shows each seller as a number and how much is open', () => {
		open(request());
		expect(screen.getByText('Seller 2')).toBeInTheDocument();
		expect(screen.getByText(/60 offered, 140 still open/)).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Cancel this request' })).toBeDisabled();
	});

	it('keeps Pay on the screen, greyed with the reason, while payment is closed', () => {
		open(request({ status: 'DRAFT', parts: [], openQty: 200, closesAt: null, canCancel: true }));
		expect(screen.getByRole('button', { name: 'Pay' })).toBeDisabled();
		expect(screen.getByText(/not open yet/)).toBeInTheDocument();
		expect(screen.queryByText(/Test only/)).toBeNull();
	});

	it('marks the stages', () => {
		expect(stagesOf('CALLED').map((s) => s.state)).toEqual(['done', 'done', 'now', 'next', 'next']);
		expect(stagesOf('CANCELLED')).toEqual([]);
	});
});
