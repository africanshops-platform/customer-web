import { useMutation, useQuery, useQueryClient } from 'react-query';
import { getEstateApi, getEstatesApi, getListingMerchantsApi } from 'app/configs/data/client/RepositoryClient';
import { getMyEstateInterestsApi, registerEstateInterestApi } from 'app/configs/data/client/RepositoryAuthClient';

/** launch-75: the public estates directory. */
export function useGetEstates(filters = {}) {
	return useQuery(['__public_estates', filters], () => getEstatesApi(filters), { keepPreviousData: true, staleTime: 20000 });
}

/** launch-75: one approved estate with its unit types and homes that can be bought or rented now. */
export function useGetEstate(slug) {
	return useQuery(['__public_estate', slug], () => getEstateApi(slug), { enabled: Boolean(slug), staleTime: 20000, retry: false });
}

/** launch-75: register interest in an estate. */
export function useRegisterEstateInterest(slug) {
	const qc = useQueryClient();
	return useMutation((data) => registerEstateInterestApi(slug, data), { onSuccess: () => qc.invalidateQueries('__my_estate_interests') });
}

/** launch-75: the signed-in buyer's own registrations. */
export function useMyEstateInterests(enabled = true) {
	return useQuery('__my_estate_interests', getMyEstateInterestsApi, { enabled, staleTime: 20000, retry: false });
}

/** launch-75: real-estate merchants (companies with public homes), with home counts, verified badge and distance when near-me is on. */
export function useListingMerchants(params = {}) {
	return useQuery(['__listing_merchants', params], () => getListingMerchantsApi(params), { keepPreviousData: true, staleTime: 30000 });
}
