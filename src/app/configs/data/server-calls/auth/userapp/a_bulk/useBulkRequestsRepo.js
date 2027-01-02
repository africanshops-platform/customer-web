import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from 'react-query';
import {
	cancelBulkRequestApi,
	createBulkRequestApi,
	getBulkGoodsApi,
	getMyBulkRequestApi,
	getMyBulkRequestsApi,
	pretendPayBulkRequestApi
} from 'app/configs/data/client/RepositoryAuthClient';
import { handleApiError } from 'app/configs/data/utils/handleApiError';
import { toast } from 'app/shared-components/toast';

const data = (res) => res.data;

export const useBulkGoods = () => useQuery(['__bulk_goods'], () => getBulkGoodsApi().then(data), { staleTime: 3600000 });

export const useMyBulkRequests = () =>
	useInfiniteQuery(['__my_bulk'], ({ pageParam }) => getMyBulkRequestsApi(pageParam).then(data), {
		getNextPageParam: (last) => last?.nextCursor ?? undefined,
		staleTime: 15000
	});

export const useMyBulkRequest = (id) =>
	useQuery(['__my_bulk_one', id], () => getMyBulkRequestApi(id).then(data), {
		enabled: Boolean(id),
		// Sellers offer while it is open on the screen.
		refetchInterval: (r) => (r?.status === 'OPEN' ? 20000 : false)
	});

function useBulkChange(call, said, failed) {
	const queryClient = useQueryClient();

	return useMutation((arg) => call(arg).then(data), {
		onSuccess: (request) => {
			toast.success(said);
			queryClient.setQueryData(['__my_bulk_one', request.id], request);
		},
		onError: (error) => handleApiError(error, failed),
		onSettled: () => {
			queryClient.invalidateQueries('__my_bulk');
			queryClient.invalidateQueries('__my_bulk_one');
		}
	});
}

export const useCreateBulkRequest = () => useBulkChange(createBulkRequestApi, 'Your request is saved.', 'Could not save your request');
export const useCancelBulkRequest = () => useBulkChange(cancelBulkRequestApi, 'Your request is cancelled.', 'Could not cancel your request');
export const usePretendPayBulkRequest = () => useBulkChange(pretendPayBulkRequestApi, 'Your request is open to sellers.', 'Could not open your request');
