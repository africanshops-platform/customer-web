import { useQuery } from 'react-query';
import { getEstateApi, getEstatesApi } from 'app/configs/data/client/RepositoryClient';

/** launch-75: the public estates directory. */
export function useGetEstates(filters = {}) {
	return useQuery(['__public_estates', filters], () => getEstatesApi(filters), { keepPreviousData: true, staleTime: 20000 });
}

/** launch-75: one approved estate with its unit types and homes that can be bought or rented now. */
export function useGetEstate(slug) {
	return useQuery(['__public_estate', slug], () => getEstateApi(slug), { enabled: Boolean(slug), staleTime: 20000, retry: false });
}
