import { useMutation, useQuery, useQueryClient } from 'react-query';
import { getOpenViewingTimesApi } from 'app/configs/data/client/RepositoryClient';
import { bookEstateViewingApi, cancelEstateViewingApi, getMyEstateViewingsApi } from 'app/configs/data/client/RepositoryAuthClient';
import { toast } from 'app/shared-components/toast';

const OPEN_KEY = '__openViewingTimes';
const MINE_KEY = '__myEstateViewings';

/** reg-250: `hasCalendar` false means the company set no hours. `enabled` false while the panel is closed. */
export const useOpenViewingTimes = (targetType, id, enabled = true) =>
	useQuery([OPEN_KEY, targetType, id], () => getOpenViewingTimesApi(targetType, id), { enabled: Boolean(id) && enabled, retry: false });

export const useMyEstateViewings = (enabled = true) => useQuery(MINE_KEY, getMyEstateViewingsApi, { enabled });

function useViewingAction(fn, { ok, fail }) {
	const queryClient = useQueryClient();
	const refresh = () => {
		queryClient.invalidateQueries(MINE_KEY);
		queryClient.invalidateQueries(OPEN_KEY);
	};
	return useMutation(fn, {
		onSuccess: () => {
			toast.success(ok);
			refresh();
		},
		onError: (error) => {
			const message = error?.response?.data?.message;
			toast.error(Array.isArray(message) ? message[0] : message || fail);
			// the time may have just filled up
			refresh();
		}
	});
}

export const useBookEstateViewing = () => useViewingAction(bookEstateViewingApi, { ok: 'Viewing requested. The company will confirm it.', fail: 'Could not book this viewing' });
export const useCancelEstateViewing = () => useViewingAction(cancelEstateViewingApi, { ok: 'Viewing cancelled', fail: 'Could not cancel this viewing' });
