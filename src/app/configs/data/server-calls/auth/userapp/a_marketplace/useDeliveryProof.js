import { useMutation, useQuery, useQueryClient } from 'react-query';
import { allowBuyerPhotoApi, answerDeliveryProofApi, getDeliveryProofApi } from 'app/configs/data/client/RepositoryAuthClient';
import { handleApiError } from 'app/configs/data/utils/handleApiError';

const KEEP_MS = 8 * 60000; // the links work for ten minutes
const seen = new Map();
const key = (orderId) => ['__delivery_proof', orderId];

/** Every refresh brings a new link to the same photo: keep the first while it works, so pictures do not reload every few seconds. */
export function steadyLinks(proof, now = Date.now()) {
	return {
		...proof,
		photos: proof.photos.map((p) => {
			const had = seen.get(p.id);
			if (had && now - had.at < KEEP_MS) return { ...p, url: had.url };
			seen.set(p.id, { url: p.url, at: now });
			return p;
		})
	};
}

/** `live`: the order is on its way, so look again every few seconds; the rider takes the photos at the buyer's door. */
export function useDeliveryProof(orderId, { enabled = true, live = false } = {}) {
	return useQuery(key(orderId), () => getDeliveryProofApi(orderId).then((r) => steadyLinks(r.data)), {
		enabled: enabled && Boolean(orderId),
		refetchInterval: live ? 8000 : false,
		retry: 1
	});
}

const useProofChange = (api, orderId) => {
	const queryClient = useQueryClient();
	return useMutation((value) => api(orderId, value).then((r) => steadyLinks(r.data)), {
		onSuccess: (proof) => queryClient.setQueryData(key(orderId), proof),
		onError: (error) => handleApiError(error, 'That was not saved. Please try again.')
	});
};
export const useAnswerDeliveryProof = (orderId) => useProofChange(answerDeliveryProofApi, orderId);
export const useAllowBuyerPhoto = (orderId) => useProofChange(allowBuyerPhotoApi, orderId);
