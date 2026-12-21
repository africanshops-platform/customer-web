import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from 'react-query';
import { useSendEnquiry } from '../useEnquiryRepo';
import { toast } from 'app/shared-components/toast';

jest.mock('app/configs/data/client/RepositoryAuthClient', () => ({
	getMyConversationsApi: jest.fn(),
	getMyEnquiryApi: jest.fn(),
	sendEnquiryApi: jest.fn()
}));
jest.mock('app/shared-components/toast', () => ({ toast: { error: jest.fn(), success: jest.fn() } }));

const { sendEnquiryApi } = jest.requireMock('app/configs/data/client/RepositoryAuthClient');
const wrapper = ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;

describe('useSendEnquiry', () => {
	beforeEach(() => jest.clearAllMocks());

	it('tells the buyer when a message did not send', async () => {
		sendEnquiryApi.mockRejectedValue(new Error('network down'));
		const { result } = renderHook(() => useSendEnquiry('p1'), { wrapper });
		await act(async () => {
			result.current.mutate({ text: 'hello' });
		});
		await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
		expect(toast.error.mock.calls[0][1]).toMatch(/did not send/i);
	});

	it('stays quiet when the message goes through', async () => {
		sendEnquiryApi.mockResolvedValue({ data: {} });
		const { result } = renderHook(() => useSendEnquiry('p1'), { wrapper });
		await act(async () => {
			result.current.mutate({ text: 'hello' });
		});
		await waitFor(() => expect(result.current.isSuccess).toBe(true));
		expect(toast.error).not.toHaveBeenCalled();
	});
});
