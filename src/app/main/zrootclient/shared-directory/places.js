import { useQuery } from 'react-query';
import {
	getBOperationalCountries,
	getLgasByStateId,
	getMarketsByLgaId,
	getStateByCountryId
} from 'app/configs/data/client/RepositoryClient';

export const idOf = (x) => x?.id || x?._id;
export const listIn = (data, key) => data?.data?.[key] || [];

/** Nigeria's states, then the local governments and markets under the chosen ones. */
export function usePlaces(state, lga) {
	const countries = useQuery('dir-countries', getBOperationalCountries, { staleTime: 300000 });
	const all = countries.data?.data?.countries || [];
	const country = all.find((c) => c.name === 'Nigeria') || all[0];
	const states = useQuery(['dir-states', idOf(country)], () => getStateByCountryId(idOf(country)), { enabled: Boolean(country), staleTime: 300000 });
	const lgas = useQuery(['dir-lgas', state], () => getLgasByStateId(state), { enabled: Boolean(state), staleTime: 300000 });
	const markets = useQuery(['dir-markets', lga], () => getMarketsByLgaId(lga), { enabled: Boolean(lga), staleTime: 300000 });
	return { states: listIn(states.data, 'states'), lgas: listIn(lgas.data, 'lgas'), markets: listIn(markets.data, 'markets') };
}
