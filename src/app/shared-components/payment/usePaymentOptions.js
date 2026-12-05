import { useQuery } from 'react-query';
import { getCheckoutPaymentOptions } from 'app/configs/data/client/RepositoryAuthClient';

/**
 * The ways to pay to list (an admin decides; founder, 5 Dec 2026). Disabled ones are not listed; unavailable and coming-soon ones are greyed.
 * If the list cannot be read, Paystack stays: the Pay button is still gated by checkout readiness and the server refuses a
 * switched-off option, so this never lets a payment through that should not happen.
 */
export function listedPaymentOptions(known, data) {
	const listed = Array.isArray(data?.options) ? data.options : [{ code: 'PAYSTACK', available: true }];
	return listed.map((o) => {
		const mine = known.find((p) => p.keycode === o.code);
		const note = o.available ? null : o.state === 'COMING_SOON' ? 'Coming soon' : 'Temporarily unavailable';
		return { type: o.label, keycode: o.code, desc: '', ...mine, available: !!o.available, note };
	});
}

export default function usePaymentOptions(known) {
	const { data } = useQuery(['__checkoutPaymentOptions'], () => getCheckoutPaymentOptions(), {
		staleTime: 15000,
		refetchInterval: 30000,
		select: (res) => res?.data
	});
	return listedPaymentOptions(known, data);
}
