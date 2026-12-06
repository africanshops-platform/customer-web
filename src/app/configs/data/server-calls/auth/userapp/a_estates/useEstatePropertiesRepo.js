import { getAllEstatessPropertyApi, getEstatePropertyApi } from 'app/configs/data/client/RepositoryClient';
import { useInfiniteQuery, useQuery } from 'react-query';

export default function useGetAllEstateProperties(filters = {}) {
	return useQuery(['__estates', filters], () => getAllEstatessPropertyApi(filters), {
		keepPreviousData: true, // Keep showing previous data while fetching new filtered data
		staleTime: 20000 // Consider data fresh for 20 seconds
	});
} // (Msvs => Done)

/** The same listings, a page of `limit` at a time for infinite scroll. The next page starts where the loaded ones end. */
export function useInfiniteEstateProperties(filters = {}, limit = 20) {
	return useInfiniteQuery(
		['__estatesInfinite', filters, limit],
		({ pageParam = 0 }) => getAllEstatessPropertyApi({ ...filters, limit, offset: pageParam }),
		{
			staleTime: 20000,
			getNextPageParam: (last, all) => (last?.data?.pagination?.hasMore ? all.length * limit : undefined)
		}
	);
}

/** *get menu of single Estate property */
export function useGetEstateProperty(propertyId) {
	// if(!propertyId || propertyId === 'new'){
	//   return {};
	// }
	return useQuery(['__estatesMenu', propertyId], () => getEstatePropertyApi(propertyId), {
		enabled: Boolean(propertyId)
		// staleTime: 2000,
	});
}
