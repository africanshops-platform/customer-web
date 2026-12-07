import { getAllEstatessPropertyApi, getEstatePropertyApi } from 'app/configs/data/client/RepositoryClient';
import { useInfiniteQuery, useQuery } from 'react-query';

export default function useGetAllEstateProperties(filters = {}) {
	return useQuery(['__estates', filters], () => getAllEstatessPropertyApi(filters), {
		keepPreviousData: true, // Keep showing previous data while fetching new filtered data
		staleTime: 20000 // Consider data fresh for 20 seconds
	});
} // (Msvs => Done)

/**
 * The same listings, a page of `limit` at a time for infinite scroll (docs/design-system/infinite-scroll.md).
 * Each page continues after the last home of the one before (a cursor), so a home listed while the buyer scrolls never repeats or hides one.
 * Near-me results are ranked by distance, so they continue by offset instead.
 */
export function useInfiniteEstateProperties(filters = {}, limit = 20) {
	const near = filters.lat !== undefined && filters.lng !== undefined;
	return useInfiniteQuery(
		['__estatesInfinite', filters, limit],
		({ pageParam }) => getAllEstatessPropertyApi({ ...filters, limit, ...(pageParam || {}) }),
		{
			staleTime: 20000,
			getNextPageParam: (last, all) => {
				const p = last?.data?.pagination;
				if (!p?.hasMore) return undefined;
				if (near) return { offset: all.length * limit };
				return p.nextCursor ? { cursor: p.nextCursor } : undefined;
			}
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
