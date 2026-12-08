import { useMutation, useQuery, useQueryClient } from 'react-query';
import { toast } from 'app/shared-components/toast';
import { AuthApi } from 'app/configs/data/client/RepositoryAuthClient';

/**
 * ############################################################
 * API Functions - Property Acquisition
 * ############################################################
 */

/**
 * Submit Payment Proof
 */
export const submitPaymentProofApi = async (formData) => {
	// Since we're now sending base64 compressed images in the payload,
	// we use JSON content type instead of multipart/form-data
	console.log('AcquisitionData (compressed base64)', formData);

	return AuthApi().post(`/real-estate/acquisitions`, formData, {
		headers: {
			'Content-Type': 'application/json'
		}
	});
};

/**
 * Submit Property Documents
 */
export const submitPropertyDocumentsApi = async (offerId, formData) => {
	const data = new FormData();

	if (formData.identityDocument) {
		data.append('identityDocument', formData.identityDocument);
	}

	if (formData.proofOfAddress) {
		data.append('proofOfAddress', formData.proofOfAddress);
	}

	if (formData.bankStatement) {
		data.append('bankStatement', formData.bankStatement);
	}

	// Add additional documents
	if (formData.additionalDocs && formData.additionalDocs.length > 0) {
		formData.additionalDocs.forEach((doc, index) => {
			data.append('additionalDocs', doc);
		});
	}

	return AuthApi().post(`/real-estate/acquisitions/${offerId}/documents`, data, {
		headers: {
			'Content-Type': 'multipart/form-data'
		}
	});
};

/**
 * Price, legal fee and total for the caller's accepted offer. Worked out on the server.
 */
export const getAcquisitionQuoteApi = async (offerId) => {
	return AuthApi().get(`/real-estate/acquisitions/quote`, { params: { offerId } });
};

/**
 * The same figures for a fixed-price property, which needs no offer.
 */
export const getFixedPriceQuoteApi = async (propertyId) => {
	return AuthApi().get(`/real-estate/acquisitions/quote`, { params: { propertyId } });
};

/**
 * Get Acquisition Status
 */
export const getAcquisitionStatusApi = async (offerId, propertyId) => {
	return AuthApi().get(`/real-estate/acquisitions/check-status`, {
		params: {
			offerId,
			propertyId
		}
	});
};

/**
 * ############################################################
 * @param {Submit Payment Proof} Mutation Hook
 * @returns
 * ############################################################
 */
export function useSubmitPaymentProof() {
	const queryClient = useQueryClient();

	return useMutation(({ formData }) => submitPaymentProofApi(formData), {
		onSuccess: (response) => {
			// Invalidate acquisition status

			queryClient.invalidateQueries('__acquisitionStatus');

			if (response.data.success) {
				toast.success(response?.data?.message || 'Payment proof submitted successfully!');
			}
		},
		onError: (error) => {
			console.error('Submit Payment Proof Error:', error);

			const errorData = error?.response?.data;

			if (errorData?.message && Array.isArray(errorData.message)) {
				errorData.message.forEach((msg) => {
					toast.error(msg);
				});
			} else if (errorData?.message && typeof errorData.message === 'string') {
				toast.error(errorData.message);
			} else {
				toast.error(error?.message || 'Failed to submit payment proof');
			}
		}
	});
}

/**
 * ############################################################
 * @param {Submit Property Documents} Mutation Hook
 * @returns
 * ############################################################
 */
export function useSubmitPropertyDocuments() {
	const queryClient = useQueryClient();

	return useMutation(({ offerId, formData }) => submitPropertyDocumentsApi(offerId, formData), {
		onSuccess: (response) => {
			// Invalidate acquisition status
			queryClient.invalidateQueries('__acquisitionStatus');

			toast.success(response?.data?.message || 'Documents submitted successfully!');
		},
		onError: (error) => {
			console.error('Submit Property Documents Error:', error);

			const errorData = error?.response?.data;

			if (errorData?.message && Array.isArray(errorData.message)) {
				errorData.message.forEach((msg) => {
					toast.error(msg);
				});
			} else if (errorData?.message && typeof errorData.message === 'string') {
				toast.error(errorData.message);
			} else {
				toast.error(error?.message || 'Failed to submit documents');
			}
		}
	});
}

/**
 * ############################################################
 * @param {Get Acquisition Status} Query Hook
 * @returns
 * ############################################################
 */
export function useGetAcquisitionStatus(offerId, propertyId) {
	return useQuery(['__acquisitionStatus', offerId, propertyId], () => getAcquisitionStatusApi(offerId, propertyId), {
		enabled: !!offerId && !!propertyId, // Only run query if both offerId and propertyId exist
		staleTime: 30000, // Consider data fresh for 30 seconds
		onError: (error) => {
			console.error('Get Acquisition Status Error:', error);

			const errorData = error?.response?.data;

			if (errorData?.message && Array.isArray(errorData.message)) {
				errorData.message.forEach((msg) => {
					toast.error(msg);
				});
			} else if (errorData?.message && typeof errorData.message === 'string') {
				toast.error(errorData.message);
			} else {
				toast.error(error?.message || 'Failed to fetch acquisition status');
			}
		}
	});
}

/** What a buyer pays for a fixed-price home (price, legal fee, total). Only for signed-in buyers: the server states the figures. */
export function useGetFixedPriceQuote(propertyId, enabled = true) {
	return useQuery(['__fixed_price_quote', propertyId], () => getFixedPriceQuoteApi(propertyId), { enabled: Boolean(propertyId) && enabled, retry: false, staleTime: 20000 });
}

/** Plan a payment: every installment plan for a home at its listed price, worked out on the server. */
export function usePaymentPlans(propertyId) {
	return useQuery(['__payment_plans', propertyId], () => AuthApi().get('/real-estate/acquisitions/plans', { params: { propertyId } }), { enabled: Boolean(propertyId), retry: false, staleTime: 60000 });
}

/** The Purchase room's figures: price, fee, total, transfer reference, company account and the home, for the buyer's accepted offer or a fixed-price home. */
export function useAcquisitionQuote(offerId, propertyId) {
	return useQuery(
		['__acquisition_quote', offerId, propertyId],
		() => AuthApi().get('/real-estate/acquisitions/quote', { params: { offerId, propertyId } }),
		{ enabled: Boolean(offerId || propertyId), retry: false }
	);
}

/** The buyer's purchase of this home, if one is open (any stage but cancelled or rejected). */
export function useMyPurchase(propertyId) {
	return useQuery(['__acquisitionStatus', 'mine', propertyId], () => getAcquisitionStatusApi(undefined, propertyId), {
		enabled: Boolean(propertyId),
		staleTime: 10000
	});
}

/** Another payment on an open purchase (the next installment): the receipt goes up and finance staff confirm it. */
export function useSendPayment() {
	const queryClient = useQueryClient();
	return useMutation(({ acquisitionId, paymentProof }) => AuthApi().put(`/real-estate/acquisitions/${acquisitionId}/payment-proof`, paymentProof), {
		onSuccess: () => {
			queryClient.invalidateQueries('__acquisitionStatus');
			toast.success('Payment sent. We will confirm it shortly.');
		},
		onError: (error) => toast.error(error?.response?.data?.message || 'Could not send the payment')
	});
}
