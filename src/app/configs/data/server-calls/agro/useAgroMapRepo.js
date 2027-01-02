import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from 'react-query';
import { getAgroProducerApi, getAgroProducersApi, getAgroRegionsApi } from 'app/configs/data/client/RepositoryClient';
import { followProducerApi, getMyFollowedProducersApi } from 'app/configs/data/client/RepositoryAuthClient';
import { handleApiError } from 'app/configs/data/utils/handleApiError';

const data = (res) => res.data;
const FOLLOWING = ['__agro_following'];

/** One level of the map: Africa's countries, a country's states, or a state's LGAs. The last answer stays while the next loads, so the map never blinks. */
export const useAgroRegions = (params) => useQuery(['__agro_regions', params], () => getAgroRegionsApi(params).then(data), { staleTime: 60000, keepPreviousData: true });

export const useAgroProducers = (params) =>
	useInfiniteQuery(['__agro_producers', params], ({ pageParam }) => getAgroProducersApi({ ...params, cursor: pageParam }).then(data), {
		getNextPageParam: (last) => last?.nextCursor ?? undefined,
		staleTime: 60000,
		keepPreviousData: true
	});

export const useAgroProducer = (id) => useQuery(['__agro_producer', id], () => getAgroProducerApi(id).then(data), { enabled: Boolean(id), staleTime: 60000 });

export const useAgroFollowing = (signedIn) => useQuery(FOLLOWING, () => getMyFollowedProducersApi().then(data), { enabled: signedIn, staleTime: 60000 });

/** Shows the new state at once and puts the old one back if the server refuses. */
export function useFollowProducer() {
	const queryClient = useQueryClient();

	return useMutation(({ id, follow }) => followProducerApi(id, follow).then(data), {
		onMutate: async ({ id, follow }) => {
			await queryClient.cancelQueries(FOLLOWING);
			const before = queryClient.getQueryData(FOLLOWING);
			queryClient.setQueryData(FOLLOWING, (now) => ({ items: (now?.items ?? []).filter((p) => follow || p.id !== id), ids: follow ? [...(now?.ids ?? []), id] : (now?.ids ?? []).filter((x) => x !== id) }));
			return { before };
		},
		onError: (error, _vars, context) => {
			queryClient.setQueryData(FOLLOWING, context?.before);
			handleApiError(error, 'That could not be saved. Please try again.');
		},
		onSettled: () => queryClient.invalidateQueries(FOLLOWING)
	});
}
