import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from 'react-query';
import { requestRefundOnUserItemInInvoiceApi } from 'app/configs/data/client/RepositoryAuthClient';
import { handleApiError } from 'app/configs/data/utils/handleApiError';
import { useRequestRefundOnOrderItem } from '../useProductsRepo';

jest.mock('app/configs/data/client/RepositoryAuthClient', () => ({ requestRefundOnUserItemInInvoiceApi: jest.fn() }));
jest.mock('app/configs/data/client/RepositoryClient', () => ({}));
jest.mock('app/configs/data/utils/handleApiError', () => ({ handleApiError: jest.fn() }));
jest.mock('react-router', () => ({ useNavigate: () => jest.fn() }));

it('tells the buyer when a refund is refused, and refreshes the order', async () => {
	const refused = new Error('Another seller has just taken this item.');
	requestRefundOnUserItemInInvoiceApi.mockRejectedValue(refused);
	const client = new QueryClient();
	const refresh = jest.spyOn(client, 'invalidateQueries');
	const wrapper = ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
	const { result } = renderHook(() => useRequestRefundOnOrderItem(), { wrapper });
	act(() => result.current.mutate('i1'));
	await waitFor(() => expect(handleApiError).toHaveBeenCalledWith(refused));
	expect(refresh).toHaveBeenCalledWith(['__authuser_order_items']);
});
