import { useMutation, useQuery, useQueryClient } from 'react-query';
import { toast } from 'app/shared-components/toast';
import { getMyConversationsApi, getMyEnquiryApi, sendEnquiryApi } from 'app/configs/data/client/RepositoryAuthClient';

/** launch-75: every conversation the buyer has (the Messages screen), newest first. Refreshes so a company's reply shows up. */
export function useMyConversations() {
	return useQuery(['__home_conversations'], getMyConversationsApi, { refetchInterval: 20000, staleTime: 10000 });
}

const key = (propertyId) => ['__home_enquiry', propertyId];

/** launch-75: the buyer's own chat on a home. Refreshes while the chat is open so the company's reply appears. */
export function useMyEnquiry(propertyId, enabled, open) {
	return useQuery(key(propertyId), () => getMyEnquiryApi(propertyId), { enabled: Boolean(propertyId) && enabled, refetchInterval: open ? 8000 : 30000, retry: false });
}

/** launch-75: write to the company that listed the home. */
export function useSendEnquiry(propertyId) {
	const qc = useQueryClient();
	return useMutation((data) => sendEnquiryApi({ propertyId, ...data }), {
		onSuccess: () => {
			qc.invalidateQueries(key(propertyId));
			qc.invalidateQueries(['__home_conversations']);
		},
		// A message that did not go must say so: the text stays in the box and the buyer can try again
		onError: (e) => toast.error(e, 'Your message did not send. Please try again.')
	});
}
