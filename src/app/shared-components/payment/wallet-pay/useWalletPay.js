import { useMutation, useQuery, useQueryClient } from 'react-query';
import { payBookingFromWalletApi, walletCheckoutStatusApi } from 'app/configs/data/client/RepositoryAuthClient';
import useGetUsersAccountBalance from 'app/configs/data/server-calls/userwalletaccountdetails/useUserWalletAccountDetails';

/** Is paying from the wallet on, and what is in the wallet. Reads the server's answer only; fails closed to "off". */
export function useWalletPayInfo() {
	const status = useQuery(['__walletCheckoutStatus'], walletCheckoutStatusApi, { staleTime: 15000, refetchInterval: 30000, retry: false, select: (res) => res?.data });
	const balance = useGetUsersAccountBalance();

	return {
		enabled: status.data?.enabled === true,
		balanceKobo: balance.data?.data?.availableBalance ?? balance.data?.availableBalance ?? null,
		loading: status.isLoading || balance.isLoading
	};
}

/** Pays the reservation. A needed authenticator code is asked for and retried by the shared API client (step-up header), so this never handles a code. */
export function useWalletPayBooking() {
	const client = useQueryClient();

	return useMutation(payBookingFromWalletApi, {
		onSuccess: () => {
			client.invalidateQueries(['__user_account_balance']);
		}
	});
}
