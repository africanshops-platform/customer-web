import { fireEvent, render, screen } from '@testing-library/react';
import ReportGoodsDialog from '../ReportGoodsDialog';

const mockCreate = jest.fn();
jest.mock('app/configs/data/server-calls/auth/userapp/a_disputes/useDisputesRepo', () => ({ useCreateDispute: () => ({ mutate: mockCreate }) }));
jest.mock('app/shared-components/toast', () => ({ toast: { error: jest.fn() } }));
jest.mock('../shrinkPhoto', () => ({ shrinkPhoto: async (f) => `data:image/jpeg;base64,${f.name}` }));

it('needs the item, what is wrong and some words; sends at most four photos (reg-431)', async () => {
	const items = [{ id: 'i1', name: 'Power bank' }, { id: 'i2', name: 'Beans' }];
	render(<ReportGoodsDialog orderId="o1" items={items} deliveryPhotos={[{ id: 'p', orderItemId: 'i1', url: 'https://x' }]} onClose={jest.fn()} />);
	const send = screen.getByRole('button', { name: 'Send report' });
	expect(send).toBeDisabled();
	fireEvent.click(screen.getByText('Power bank'));
	expect(screen.getByText(/The photo taken at delivery goes with your report/)).toBeInTheDocument();
	fireEvent.click(screen.getByText('Damaged'));
	fireEvent.change(screen.getByLabelText('Tell us what you see'), { target: { value: 'Cracked' } });
	fireEvent.change(screen.getByLabelText(/Add photo/), { target: { files: ['a', 'b', 'c', 'd', 'e'].map((n) => new File(['x'], n)) } });
	expect(await screen.findByText('4 of 4')).toBeInTheDocument();
	expect(screen.queryByLabelText(/Add photo/)).toBeNull();
	fireEvent.click(send);
	expect(mockCreate.mock.calls[0][0]).toEqual({
		orderId: 'o1', orderType: 'PRODUCT', subject: 'Damaged: Power bank', description: 'Cracked', orderItemId: 'i1',
		photos: ['a', 'b', 'c', 'd'].map((n) => `data:image/jpeg;base64,${n}`)
	});
});
