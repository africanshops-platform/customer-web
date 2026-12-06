import { useMutation, useQuery, useQueryClient } from 'react-query';
import { getMyEnquiryApi, sendEnquiryApi } from 'app/configs/data/client/RepositoryAuthClient';

const key = (propertyId) => ['__home_enquiry', propertyId];

/** launch-75: the buyer's own chat on a home. Refreshes while the chat is open so the company's reply appears. */
export function useMyEnquiry(propertyId, enabled, open) {
	return useQuery(key(propertyId), () => getMyEnquiryApi(propertyId), { enabled: Boolean(propertyId) && enabled, refetchInterval: open ? 8000 : 30000, retry: false });
}

/** launch-75: write to the company that listed the home. */
export function useSendEnquiry(propertyId) {
	const qc = useQueryClient();
	return useMutation((data) => sendEnquiryApi({ propertyId, ...data }), { onSuccess: () => qc.invalidateQueries(key(propertyId)) });
}
