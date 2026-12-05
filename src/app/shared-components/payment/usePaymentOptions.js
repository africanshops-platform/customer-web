import { useQuery } from 'react-query';
import { getCheckoutPaymentOptions } from 'app/configs/data/client/RepositoryAuthClient';

/**
 * Which of the ways to pay this screen knows about are switched on (an admin decides; founder, 5 Dec 2026). Only options the server lists as
 * available are shown. If the list cannot be read, Paystack stays: the Pay button is still gated by checkout readiness and the server refuses a
 * switched-off option, so this never lets a payment through that should not happen.
 */
export function availablePaymentOptions(known, data) {
	const codes = Array.isArray(data?.options) ? data.options.filter((o) => o.available).map((o) => o.code) : ['PAYSTACK'];
	return known.filter((p) => codes.includes(p.keycode));
}

export default function usePaymentOptions(known) {
	const { data } = useQuery(['__checkoutPaymentOptions'], () => getCheckoutPaymentOptions(), {
		staleTime: 15000,
		refetchInterval: 30000,
		select: (res) => res?.data
	});
	return availablePaymentOptions(known, data);
}
