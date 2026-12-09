import {
	getAllAmenitiesApi,
	getAllBookingsPropertyApi,
	getBookingPropertyApi
} from 'app/configs/data/client/RepositoryClient';
import { useInfiniteQuery, useQuery } from 'react-query';

export default function useGetAllBookingProperties(filters = {}) {
	return useQuery(['__bookingProps', filters], () => getAllBookingsPropertyApi(filters), {
		keepPreviousData: true, // Keep showing previous data while fetching new filtered data
		staleTime: 20000 // Consider data fresh for 20 seconds
	});
} // (Msvs => Done)

/** *get menu of single booking property */
export function useGetBookingProperty(propertyId) {
	// if(!propertyId || propertyId === 'new'){
	//   return {};
	// }

	console.log('useGetBookingProperty', propertyId);
	return useQuery(['__bookingProps', propertyId], () => getBookingPropertyApi(propertyId), {
		enabled: Boolean(propertyId)
		// staleTime: 2000,
	});
}

export function useGetAllAmenities(filters = {}) {
	return useQuery(['__bookingProps', filters], () => getAllAmenitiesApi(filters), {
		keepPreviousData: true, // Keep showing previous data while fetching new filtered data
		staleTime: 20000 // Consider data fresh for 20 seconds
	});
} // (Msvs => Done)

/**
 * reg-194: the stay list as an infinite list, 20 per page (founder rule 6 Dec 2026). Offset paging: the next page starts after what is
 * already loaded, until the total is reached. `filters` are the API parameters; a changed filter starts again at page 1.
 */
export function useInfiniteBookingProperties(filters = {}, limit = 20) {
	return useInfiniteQuery(
		['__bookingPropsInfinite', filters, limit],
		({ pageParam }) => getAllBookingsPropertyApi({ ...filters, limit, offset: pageParam || 0 }),
		{
			staleTime: 20000,
			getNextPageParam: (last, all) => {
				const total = last?.data?.pagination?.total || 0;
				const loaded = all.reduce((n, pg) => n + (pg?.data?.bookingLists?.length || 0), 0);

				return loaded < total ? loaded : undefined;
			}
		}
	);
}
