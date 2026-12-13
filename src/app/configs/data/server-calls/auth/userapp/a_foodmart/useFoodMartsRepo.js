import {
	addToUserFoodCartApi,
	calculateFoodCartShippingApi,
	createTableReservationApi,
	getEligibleTablesForOrderApi,
	getUserFoodCartApi,
	getUserFoodInvoicesAndItemsByIdEnpoint,
	canReviewFoodMenuApi,
	createFoodMenuReviewApi,
	getUserFoodInvoicesEnpoint,
	getUserSealedFoodOrdersEndpoint,
	payAndPlaceFoodOrderApi,
	getFoodDeliveryLiveApi,
	reissueFoodDeliveryCodeApi,
	cancelMyFoodOrderApi,
	updateUserFoodCartApi
} from 'app/configs/data/client/RepositoryAuthClient';
import {
	getAllFoodMarts,
	getFoodMartMenuApi,
	getFoodMenuReviews,
	getFoodMartSingleMenuItemApi,
	getMyFoodCartpi,
	getRcsFoodMartMenuItemsApi
} from 'app/configs/data/client/RepositoryClient';
import { handleApiError as handleNestJSError } from 'app/configs/data/utils/handleApiError';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from 'react-query';
import { useNavigate } from 'react-router';
import { showCartBlocked } from 'app/shared-components/cart-blocked/cartBlocked';
import { toast } from 'app/shared-components/toast';

/**
 * Handles NestJS and generic API errors and displays appropriate toast messages.
 * Covers: validation arrays, single strings, nested error objects, network errors, fallback.
 *
 * @param {Error} error - The error object from the API call
 * @param {Object} options
 * @param {boolean} options.logError - Whether to log the error to console (default: true)
 * @param {string} options.fallbackMessage - Fallback message when no error message is found
 * @param {Function} options.onErrorCallback - Optional callback after error handling (e.g. rollback)
 */
const handleApiError = (error, options = {}) => {
	const {
		logError = true,
		fallbackMessage = 'An unexpected error occurred. Please try again.',
		onErrorCallback = null
	} = options;

	if (logError) {
		console.error('API Error:', error);
		console.error('Error Response:', error?.response?.data);
	}

	const errorData = error?.response?.data;
	const errorMessage = errorData?.message;

	// Case 1: Array of validation error messages (NestJS class-validator)
	if (Array.isArray(errorMessage)) {
		errorMessage.forEach((msg) => toast.error(msg));
		if (onErrorCallback) onErrorCallback();
		return;
	}

	// Case 2: Single string message
	if (typeof errorMessage === 'string') {
		toast.error(errorMessage);
		if (onErrorCallback) onErrorCallback();
		return;
	}

	// Case 3: Nested error object  { error: 'Bad Request', message: '...' }
	if (errorData?.error) {
		toast.error(`${errorData.error}: ${errorData.message || 'Unknown error'}`);
		if (onErrorCallback) onErrorCallback();
		return;
	}

	// Case 4: Network / timeout errors — keep technical detail out of the UI
	if (error?.message) {
		if (error.message.includes('Network Error') || error.message.includes('timeout')) {
			toast.error('Network error. Please check your connection and try again.');
			if (onErrorCallback) onErrorCallback();
			return;
		}

		toast.error(error.message);
		if (onErrorCallback) onErrorCallback();
		return;
	}

	// Case 5: Fallback
	toast.error(fallbackMessage);
	if (onErrorCallback) onErrorCallback();
};

/** *1) Get All FoodMart/RCS with filters */
export default function useGetAllFoodMarts(filters = {}) {
	return useQuery(['__foodmarts', filters], () => getAllFoodMarts(filters), { keepPreviousData: true });
} // (Mcsvs => Done)


/**
 * reg-184: the restaurant list as an infinite list, 20 per page, cursor paging (offset while near-me ranks by distance).
 * `filters` are the API parameters (title, foodMartCategory, openNow, minRating, sort, lat/lng ...); a changed filter starts again at page 1.
 */
export function useInfiniteFoodMarts(filters = {}, limit = 20) {
	const near = filters.lat !== undefined && filters.lng !== undefined;

	return useInfiniteQuery(
		['__foodmartsInfinite', filters, limit],
		({ pageParam }) => getAllFoodMarts({ ...filters, limit, ...(pageParam || {}) }),
		{
			staleTime: 20000,
			getNextPageParam: (last, all) => {
				const p = last?.data?.pagination;
				if (!p) return undefined;
				if (near) {
					// near-me pages by distance rank: offset paging, and "more" is whatever is left of the total
					const loaded = all.reduce((n, pg) => n + (pg?.data?.foodmarts?.length || 0), 0);

					return loaded < (p.total || 0) ? { offset: loaded } : undefined;
				}

				return p.hasMore && p.nextCursor ? { cursor: p.nextCursor } : undefined;
			}
		}
	);
}

/** reg-184: the dish list of one restaurant as an infinite list (category, fulfilment, available-only, sort; cursor paging). */
export function useInfiniteRcsMenu(martId, filters = {}, limit = 20) {
	return useInfiniteQuery(
		['__foodmartRcsMenuInfinite', martId, filters, limit],
		({ pageParam }) => getRcsFoodMartMenuItemsApi(martId, { ...filters, limit, ...(pageParam || {}) }),
		{
			enabled: Boolean(martId),
			staleTime: 20000,
			getNextPageParam: (last) => {
				const p = last?.data?.pagination;

				return p?.hasMore && p.nextCursor ? { cursor: p.nextCursor } : undefined;
			}
		}
	);
}

/** *2) Get single food-mart-SHOP/RCS */
export function useGetMartMenu(martId) {
	return useQuery(['__foodmartsMenu', martId], () => getFoodMartMenuApi(martId), {
		enabled: Boolean(martId)
	});
} // (Mcsvs => Done)

/** *get menu of single food-mart-SHOP/RCS-Listing */
export function useGetRCSMenuItems(martId) {
	return useQuery(['__foodmartRcsMenu', martId], () => getRcsFoodMartMenuItemsApi(martId), {
		enabled: Boolean(martId)
	});
} // (Mcsvs => Done)

export function useGetSingleMenuItem(rcsId, menuId) {
	return useQuery(['__menuitem', rcsId, menuId], () => getFoodMartSingleMenuItemApi(rcsId, menuId), {
		enabled: Boolean(rcsId, menuId)
	});
} // (Mcsvs => Done)

/** *
 * #######################################################################################
 * FOOD CART MANAGEMENT STARTS HERE
 * ###########################################################################################
 */
export function useGetMyFoodCart(userId) {
	if (!userId || userId === 'new') {
		return {};
	}

	return useQuery(['__foodcart'], getUserFoodCartApi);
} // (Mcsvs => Done)

/** *get my food cart by user credentials */
export function useGetMyFoodCartByUserCred(userId) {
	if (!userId || userId === 'new') {
		return {};
	}

	return useQuery(['__foodcart'], getMyFoodCartpi);
} // (Mcsvs => Done)

/** **Create add to foodcart */
export function useAddToFoodCart() {
	const queryClient = useQueryClient();

	return useMutation(
		(foodCartItem) => addToUserFoodCartApi(foodCartItem),
		{
			onSuccess: (data) => {
				if (data?.data?.success) {
					toast.success(data?.data?.message || 'Added to cart successfully!');
					queryClient.invalidateQueries(['__foodcart']);
					queryClient.refetchQueries('__foodcart', { force: true });
				}
			},
			// reg-177: a refused add (sold out, not available, another restaurant's food in the cart) opens the same illustrated pop-up as the marketplace
			onError: (error) => showCartBlocked(error, { cart: 'food' })
		}
	);
} // (Mcsvs => Done)

/** Live shipping estimate for the food-cart-review page — recalculated as the customer
 * picks/changes their destination. No global error toast: an unresolved route while the
 * user is still mid-selection isn't an error worth interrupting them for — the caller
 * shows an inline "unavailable" state instead (see FoodCartSummaryAndPay.jsx). */
export function useCalculateFoodCartShipping() {
	return useMutation((destinationData) => calculateFoodCartShippingApi(destinationData), {
		onError: (error) => {
			console.warn('Food shipping calculation failed:', error?.response?.data || error?.message);
		}
	});
}

/** Updated Food cart item quantity */
export function useUpdateFoodCartItemQty() {
	const queryClient = useQueryClient();

	return useMutation(
		(foodCartItem) => updateUserFoodCartApi(foodCartItem),
		{
			onSuccess: (data, variables) => {
				if (data?.data?.success) {
					// The count on the stepper is the feedback for + and -; only a removal says so.
					if (variables?.flag === 'delete') toast.success('Removed from your cart');
					queryClient.invalidateQueries(['__foodcart']);
					queryClient.refetchQueries('__foodcart', { force: true });
				}
			},
			onError: (error) => {
				// A refused + (only N left) gets the plain pop-up; anything else keeps the usual error message.
				if (error?.response?.status === 409) showCartBlocked(error, { cart: 'food' });
				else handleApiError(error, { fallbackMessage: 'Failed to update cart quantity. Please try again.' });
			}
		}
	);
} // (Mcsvs => Done)

/** *
 * #######################################################################################
 * FOOD CART MANAGEMENT ENDS HERE
 * ###########################################################################################
 * ------------------------------------------------------------------------------------------
 */

/** *
 * #################################################################
 * ORDER FOR FOOD MANAGEMENT STARTS HERE
 * #################################################################
 */

/** ***The customer's live delivery view of their own order (partner, phone, rider position): polled while it is active. */
export function useFoodDeliveryLive(orderId, enabled) {
	return useQuery(['__food_delivery_live', orderId], () => getFoodDeliveryLiveApi(orderId), {
		enabled: Boolean(orderId) && Boolean(enabled),
		refetchInterval: 10000,
		staleTime: 5000
	});
}

/** ***Ask for a NEW food delivery code for my order (the old one stops working). The plaintext comes back once. */
export function useReissueFoodDeliveryCode() {
	return useMutation((orderId) => reissueFoodDeliveryCodeApi(orderId), {
		onError: handleNestJSError
	});
}

/** ***Pay and place food order */
export function usePayAndPlaceFoodOrder() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	return useMutation(
		(orderData) => payAndPlaceFoodOrderApi(orderData),
		{
			onSuccess: (data) => {
				if (data?.data?.success) {
					toast.success(data?.data?.message || 'Order placed successfully!');
					queryClient.invalidateQueries(['__foodcart']);
					queryClient.refetchQueries('__foodcart', { force: true });
					// The delivery code is shown once on the success page (and emailed); only a hash is stored.
					navigate(`/foodmarts/${data?.data?.order?.id || data?.data?.order?._id}/payment-success`, {
						state: { deliveryCode: data?.data?.deliveryCode ?? null }
					});
				}
			},
			onError: (error, _variables, rollback) => {
				handleApiError(error, {
					fallbackMessage: 'Failed to place your order. Please try again.',
					onErrorCallback: rollback
				});
			}
		}
	);
} // (Mcsvs => Done)

/** *Get Authenticated user food-orders */
export function useGetAuthUserFoodOrders() {
	return useQuery(['__authuser_orders'], () => getUserFoodInvoicesEnpoint());
} // (Mcsvs => Done)

/** Completed (sealed) food orders of the signed-in customer */
export function useGetAuthUserSealedFoodOrders() {
	return useQuery(['__authuser_orders_sealed'], () => getUserSealedFoodOrdersEndpoint());
}

/** *Get Authenticated user food-orders and ITEMS */
export function useGetAuthUserFoodOrdersAndItems(foodOrderId) {
	if (!foodOrderId || foodOrderId === 'new') {
		return {};
	}

	return useQuery(
		['__authuser_orders_details', foodOrderId],
		() => getUserFoodInvoicesAndItemsByIdEnpoint(foodOrderId),
		{
			enabled: Boolean(foodOrderId),
			// Live tracking: poll while the kitchen is still working on it, stop once it is final.
			refetchInterval: (data) => {
				const o = data?.data?.rcs_order;
				return o && !o.isDelivered && !o.isCancelled && o.kitchenStage !== 'DECLINED' ? 30000 : false;
			}
		}
	);
} // (Mcsvs => Done)

/** *
 * #################################################################
 * TABLE RESERVATIONS (spend-gated by a paid food order)
 * #################################################################
 */

/** Which currently-available tables does this paid order's spend qualify for? */
export function useEligibleTablesForOrder(foodOrderId) {
	return useQuery(
		['__food_order_eligible_tables', foodOrderId],
		() => getEligibleTablesForOrderApi(foodOrderId),
		{ enabled: Boolean(foodOrderId) }
	);
}

/** Reserve one of those tables. */
export function useCreateTableReservation() {
	const queryClient = useQueryClient();
	return useMutation(createTableReservationApi, {
		onSuccess: (data, variables) => {
			if (data?.data?.success) {
				toast.success('Table reserved! We\'ll see you then.');
				queryClient.invalidateQueries(['__food_order_eligible_tables', variables?.triggeringOrderId]);
			}
		},
		onError: (error) => {
			handleApiError(error, { fallbackMessage: 'Failed to reserve this table. Please try again.' });
		}
	});
}

/** *
 * #################################################################
 * ORDER FOR FOOD MANAGEMENT ENDS HERE
 * #################################################################
 */


/** *
 * FOOD MENU REVIEWS (2026-10-02) — public read; the write is order-gated server-side.
 */
export function useGetFoodMenuReviews(menuId) {
	return useQuery(['__food_menu_reviews', menuId], () => getFoodMenuReviews(menuId), { enabled: Boolean(menuId) });
}

/** Whether the signed-in customer has ordered this dish (and so may review it). Never fired for guests. */
export function useCanReviewFoodMenu(menuId, signedIn) {
	return useQuery(['__food_menu_can_review', menuId], () => canReviewFoodMenuApi(menuId), {
		enabled: Boolean(menuId) && Boolean(signedIn),
		retry: false
	});
}

export function useCreateFoodMenuReview() {
	const queryClient = useQueryClient();
	return useMutation((reviewData) => createFoodMenuReviewApi(reviewData), {
		onSuccess: (_data, reviewData) => {
			toast.success('Thanks for your review!');
			queryClient.invalidateQueries(['__food_menu_reviews', reviewData?.menuId]);
		},
		onError: handleNestJSError
	});
}

/** The customer cancels their own food order; the server decides whether it is still allowed. */
export function useCancelMyFoodOrder() {
	const queryClient = useQueryClient();
	return useMutation(cancelMyFoodOrderApi, {
		onSuccess: (response) => {
			toast.success(response?.data?.message || 'Order cancelled');
		},
		onError: (error) => {
			toast.error(error?.response?.data?.message || 'The order could not be cancelled. Please try again.');
		},
		onSettled: () => queryClient.invalidateQueries()
	});
}
