import {
	addFavoriteApi,
	createAlertApi,
	deleteAlertApi,
	getMyAcquisitionsApi,
	getMyAlertsApi,
	getMyFavoritesApi,
	markAlertSeenApi,
	removeFavoriteApi
} from 'app/configs/data/client/RepositoryAuthClient';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import { toast } from 'app/shared-components/toast';

const say = (error, fallback) => toast.error(error?.response?.data?.message || fallback);

/** The signed-in buyer's saved homes. Pass `enabled: false` for a guest. */
export function useMyFavorites(enabled = true) {
	return useQuery(['__myFavorites'], getMyFavoritesApi, { enabled, staleTime: 30000 });
}

/** Save or unsave a home: pass { propertyId, saved } where saved is whether it is saved now. */
export function useToggleFavorite() {
	const queryClient = useQueryClient();
	return useMutation(({ propertyId, saved }) => (saved ? removeFavoriteApi(propertyId) : addFavoriteApi(propertyId)), {
		onSuccess: (_res, { saved }) => {
			queryClient.invalidateQueries('__myFavorites');
			toast.success(saved ? 'Removed from your saved homes' : 'Saved to your homes');
		},
		onError: (e) => say(e, 'Could not update your saved homes')
	});
}

/** Every home the buyer has started to buy, newest first. */
export function useMyAcquisitions() {
	return useQuery(['__myAcquisitions'], getMyAcquisitionsApi, { staleTime: 30000 });
}

export function useMyAlerts(enabled = true) {
	return useQuery(['__myAlerts'], getMyAlertsApi, { enabled, staleTime: 30000 });
}

export function useCreateAlert() {
	const queryClient = useQueryClient();
	return useMutation((body) => createAlertApi(body), {
		onSuccess: (res) => {
			queryClient.invalidateQueries('__myAlerts');
			toast.success(res?.data?.message || 'Alert saved');
		},
		onError: (e) => say(e, 'Could not save the alert')
	});
}

export function useMarkAlertSeen() {
	const queryClient = useQueryClient();
	return useMutation((alertId) => markAlertSeenApi(alertId), { onSuccess: () => queryClient.invalidateQueries('__myAlerts'), onError: (e) => say(e, 'Could not update the alert') });
}

export function useDeleteAlert() {
	const queryClient = useQueryClient();
	return useMutation((alertId) => deleteAlertApi(alertId), {
		onSuccess: () => {
			queryClient.invalidateQueries('__myAlerts');
			toast.success('Alert removed');
		},
		onError: (e) => say(e, 'Could not remove the alert')
	});
}
