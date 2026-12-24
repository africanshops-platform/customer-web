import { useMutation, useQuery, useQueryClient } from 'react-query';
import { AuthApi, payBookingFromWalletApi, payEngineeringFromWalletApi, payFoodFromWalletApi, payMarketplaceFromWalletApi, walletCheckoutStatusApi } from 'app/configs/data/client/RepositoryAuthClient';

/** Is paying from the wallet on, and what is in the wallet. Reads the server's answer only; fails closed to "off". */
export function useWalletPayInfo() {
	const status = useQuery(['__walletCheckoutStatus'], walletCheckoutStatusApi, { staleTime: 15000, refetchInterval: 30000, retry: false, select: (res) => res?.data });
	// The ledger balance in kobo, from the same route the Finance pages use (the old /users/accounts/get-account-details answers 404 on the gateway).
	const balance = useQuery(['__wallet_pay_balance'], () => AuthApi().get('/fintech-accounts/user/balance?currency=NGN'), {
		staleTime: 5000,
		refetchInterval: 30000,
		retry: false,
		select: (res) => res?.data?.payload ?? res?.data?.data ?? res?.data
	});

	// A person who has never funded a wallet has none yet: the server answers 404, which reads as an empty wallet (so the card offers Top up),
	// not as a failure. Any other failure is a failure: the card says so and offers a retry.
	const noWallet = balance.error?.response?.status === 404;
	const failed = balance.isError && !noWallet;

	return {
		enabled: status.data?.enabled === true,
		// switched off on purpose (the server answered "no"): the only reason a screen may leave the wallet out
		off: status.isSuccess && status.data?.enabled !== true,
		balanceKobo: noWallet ? '0' : (balance.data?.availableBalance ?? null),
		loading: status.isLoading || balance.isLoading,
		failed,
		retry: () => balance.refetch()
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

/** reg-170: pays a repair invoice. Same rules: the PIN, no money-shaped field from the page, a needed authenticator code handled by the shared client. */
export function useWalletPayEngineering() {
	const client = useQueryClient();

	return useMutation(payEngineeringFromWalletApi, {
		onSuccess: () => {
			client.invalidateQueries(['__wallet_pay_balance']);
			client.invalidateQueries(['__user_account_balance']);
		}
	});
}

/** reg-170: pays a food cart / a marketplace cart. Same rules as the others. */
export function useWalletPayFood() {
	const client = useQueryClient();

	return useMutation(payFoodFromWalletApi, {
		onSuccess: () => {
			client.invalidateQueries(['__wallet_pay_balance']);
			client.invalidateQueries(['__user_account_balance']);
		}
	});
}

export function useWalletPayMarketplace() {
	const client = useQueryClient();

	return useMutation(payMarketplaceFromWalletApi, {
		onSuccess: () => {
			client.invalidateQueries(['__wallet_pay_balance']);
			client.invalidateQueries(['__user_account_balance']);
		}
	});
}
