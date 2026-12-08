import { useMutation, useQuery, useQueryClient } from 'react-query';
import { AuthApi, payBookingFromWalletApi, walletCheckoutStatusApi } from 'app/configs/data/client/RepositoryAuthClient';

/** Is paying from the wallet on, and what is in the wallet. Reads the server's answer only; fails closed to "off". */
export function useWalletPayInfo() {
	const status = useQuery(['__walletCheckoutStatus'], walletCheckoutStatusApi, { staleTime: 15000, refetchInterval: 30000, retry: false, select: (res) => res?.data });
	// The ledger balance in kobo, from the same route the Finance pages use (the old /users/accounts/get-account-details answers 404 on the gateway).
	const balance = useQuery(['__wallet_pay_balance'], () => AuthApi().get('/fintech-accounts/user/balance?currency=NGN'), {
		staleTime: 5000,
		retry: false,
		select: (res) => res?.data?.payload ?? res?.data?.data ?? res?.data
	});

	return {
		enabled: status.data?.enabled === true,
		balanceKobo: balance.data?.availableBalance ?? null,
		loading: status.isLoading || balance.isLoading
	};
}

/** Pays the reservation. A needed authenticator code is asked for and retried by the shared API client (step-up header), so this never handles a code. */
export function useWalletPayBooking() {
	const client = useQueryClient();

	return useMutation(payBookingFromWalletApi, {
		onSuccess: () => {
			client.invalidateQueries(['__wallet_pay_balance']);
			client.invalidateQueries(['__user_account_balance']);
		}
	});
}
