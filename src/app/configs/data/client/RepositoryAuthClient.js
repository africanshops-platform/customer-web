import axios from 'axios';
import Cookies from 'js-cookie';
import { toast } from 'app/shared-components/toast';
import { resetSessionForShopUsers } from 'app/configs/utils/authUtils';
import jwtAuthConfig from 'src/app/auth/services/jwt/jwtAuthConfig';
import { getAdminAccessToken } from '../utils/opsUtils';
import { API_ENDPOINTS } from './serverEndpoints/endpoints';
import { STEP_UP_HEADER, requestStepUp, stepUpChallengeOf } from '../stepUp/stepUp';

// ─── Token-refresh state (module-level so all AuthApi() instances share it) ──
let isRefreshing = false;
let refreshQueue = [];

function drainQueue(error, token = null) {
	refreshQueue.forEach(({ resolve, reject }) => (token ? resolve(token) : reject(error)));
	refreshQueue = [];
}

async function doTokenRefresh() {
	const stored = localStorage.getItem(jwtAuthConfig.refreshTokenStorageKey);
	if (!stored) throw new Error('No refresh token stored');

	// Use a fresh instance so the global 401 interceptor does not race with this call.
	const refreshAxios = axios.create();
	const response = await refreshAxios.post(`${import.meta.env.VITE_API_BASE_URL_PROD}/auth-user/refresh-token`, {
		refreshToken: stored
	});

	const { userAccessToken, userRefreshToken } = response.data;
	if (!userAccessToken) throw new Error('Refresh response missing userAccessToken');

	localStorage.setItem(jwtAuthConfig.tokenStorageKey, userAccessToken);
	if (userRefreshToken) localStorage.setItem(jwtAuthConfig.refreshTokenStorageKey, userRefreshToken);

	return userAccessToken;
}

/**
 * ####MAIN ENDPOINTS STARTS
 */

/** ****Digital Ocean : Curent Production Main server starts */

const baseDomain = import.meta.env.VITE_API_BASE_URL_PROD; /** production & dev */

/** ****Digital Ocean : Curent Production Main server ends */
/**
 * ####MAIN ENDPOINTS ENDS
 */

export const baseUrl = `${baseDomain}`;

export const serializeQuery = (query) => {
	return Object.keys(query)
		.map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(query[key])}`)
		.join('&');
};

export function AuthApi() {
	const TOKEN = getAdminAccessToken();
	// console.log("FETCH-Token", TOKEN);

	const Api = axios.create({
		Accept: 'application/json',
		withcredentials: true,
		headers: {
			// 'Access-Control-Allow-Origin': '*',
			'Content-Type': 'application/json'
		},
		credentials: 'include',
		/** ***********Previous for Here starts */
		baseURL: baseUrl,
		// headers: customHeaders,
		/** ***************Previous for Here starts  ends */
		// headers: { accesstoken_x_user: `Bearer ${TOKEN}` },  userauthcredential
		headers: { userauthcredential: `${TOKEN}` }
	});

	Api.interceptors.response.use(
		(response) => response,
		async (error) => {
			const originalRequest = error.config;

			// A 401 on a request that opted out (the close-account password check) means "wrong password", not "session
			// expired": hand the error back and keep the user signed in.
			if (error?.response?.status === 401 && originalRequest?.skipSessionExpiry) {
				return Promise.reject(error);
			}

			if (error?.response?.status === 401) {
				// Already retried once → the refreshed token is also being rejected.
				// Stop here and log the user out to avoid an infinite loop.
				if (originalRequest._isRetry) {
					userLogOutCall();
					toast.error(
						error.response?.data?.message ?? 'Your session has expired. Please log in again.'
					);
					return Promise.reject(error);
				}

				originalRequest._isRetry = true;

				// Another request is already refreshing — queue this one.
				if (isRefreshing) {
					return new Promise((resolve, reject) => {
						refreshQueue.push({ resolve, reject });
					}).then((token) => {
						originalRequest.headers.userauthcredential = token;
						return Api(originalRequest);
					});
				}

				isRefreshing = true;
				try {
					const newToken = await doTokenRefresh();
					isRefreshing = false;
					drainQueue(null, newToken);
					originalRequest.headers.userauthcredential = newToken;
					return Api(originalRequest);
				} catch (refreshError) {
					isRefreshing = false;
					drainQueue(refreshError);
					userLogOutCall();
					toast.error('Your session has expired. Please log in again.');
					return Promise.reject(refreshError);
				}
			}

			// F30: a payment that needs the authenticator code. Ask for it, then repeat the same request with the approval.
			const challenge = stepUpChallengeOf(error);

			if (challenge && !originalRequest._stepUpTried) {
				originalRequest._stepUpTried = true;

				try {
					const approvedId = await requestStepUp(challenge);

					originalRequest.headers = { ...originalRequest.headers, [STEP_UP_HEADER]: approvedId };

					return Api(originalRequest);
				} catch (cancelled) {
					return Promise.reject(error); // closed the dialog: nothing moved, no scary message
				}
			}

			if (error?.response?.status === 403) {
				toast.error(
					error.response?.data?.message ?? 'Access denied. You do not have permission to perform this action.'
				);
				return Promise.reject(error);
			}

			return Promise.reject(error);
		}
	);

	return Api;
}

/** **********************************************************************************************
 * START: USER ACCOUNT/PROFILE SETTINGS OPERATIONS
 * Gateway endpoints for User account/profile settings functionality
 *********************************************************************************************** */

export const getApiAuthUser = () => AuthApi().get(`/auth-user/profile/get-details`); // Msvs => (Done)
export const getApiMinimizedAuthUser = () => AuthApi().get(`/users/minimized/authuser`);

/** Business feed (signed-in customer): community guidelines and reporting a post. */
export const getFeedGuidelinesStatusApi = () => AuthApi().get('/feed/guidelines/status');
export const acceptFeedGuidelinesApi = () => AuthApi().post('/feed/guidelines/accept');
export const reportFeedPostApi = ({ postId, reason, note }) => AuthApi().post(`/feed/posts/${postId}/reports`, { reason, note });

export const clientUpdateUser = (formData) => {
	console.log('UPDATE_USER_FORMDATA', formData);
	return AuthApi().put(`/auth-user/profile/update`, formData);
}; // Msvs => (Done)

export const clientLoggedInResetPassword = (formData) => {
	console.log('resetUserPass_DATA'.formData);
	return AuthApi().put('/auth-user/loggedin/settings/change-password ', formData);
}; // Msvs => (Done)

export const clientLoggedInResetEmail = (formData) =>
	AuthApi().put('/auth-user/loggedin/settings/change-email/initiate ', formData);

export const clientComfirmActivateNewEmail = (formData) =>
	AuthApi().put('/auth-user/loggedin/settings/change-email/confirm ', formData);

export const closeUserAccount = (formData) =>
	AuthApi().put('/auth-user/loggedin/settings/close-account', formData, { skipSessionExpiry: true });

/** Read-only: can this account be closed right now, and if not, why. */
export const getCloseAccountReadiness = () =>
	AuthApi().get('/auth-user/loggedin/settings/close-account/readiness', { skipSessionExpiry: true });

/** **********************************************************************************************
 * END: USER ACCOUNT/PROFILE SETTINGS OPERATIONS
 *********************************************************************************************** */

// SHopPlans Routes
export const updateShopPlanById = (id, planFormData) => AuthApi().put(`/shopplans/${id}`, planFormData);

export const createApiShopPlan = (planFormData) => AuthApi().post('/shopplans', planFormData);

/**
 * ############################################################
 * @param {Market place Users Orders Routesstarts} FormData
 * @returns
 * ############################################################
 */
export const createApiOrder = (FormData) => AuthApi().post('/userorders', FormData);
// export const logOut = async () => {
//     // dispatch({ type: "LOGOUT" });
//     Cookies.remove('authClientUserInfo');
// };

export const getPlacedOrders = (id) => AuthApi().get(`/user-orders/order-item/${id}/view`); // (Done => Msvs)

/** Delivery code (2026-10-01): a NEW code for this order — the old one stops working. The plaintext is returned once. */
/** Food order delivery code (2026-10-02): same idea, food-order-service owns it. */
export const getFoodDeliveryLiveApi = (orderId) => AuthApi().get(`/rcs-food-orders/${orderId}/delivery-live`);
export const cancelMyFoodOrderApi = (orderId) => AuthApi().put(`/rcs-food-orders/${orderId}/cancel`);
export const reissueFoodDeliveryCodeApi = (orderId) => AuthApi().put(`/rcs-food-orders/${orderId}/delivery-code/reissue`);
export const reissueDeliveryCodeApi = (orderId) => AuthApi().put(`/user-orders/${orderId}/delivery-code/reissue`);

export const onSuccessPlacedOrders = (id) => AuthApi().put(`/userorders/${id}`);

export const onENairaPlacedOrders = (id, shopFormData) => AuthApi().put(`/userorders/enairapay/${id}`, shopFormData);

export const onSuccessENairaPlacedOrdersPay = (id, shopFormData) =>
	AuthApi().put(`/userorders/successenairapay/${id}`, shopFormData);

export const getUserInvoices = () => AuthApi().get(`/user-orders/my-orders`); // (Msvs => Done)
/** History: my finished (settled and sealed) marketplace order items */
export const getUserSealedOrderItems = (limit = 50, offset = 0) =>
	AuthApi().get(`/user-orders/my-orders/sealed`, { params: { limit, offset } });

export const cancelUserItemInInvoiceApi = (id) => {
	return AuthApi().put(`/userorders/${id}/cancel-orderitem`);
};

export const requestRefundOnUserItemInInvoiceApi = (id) => AuthApi().put(`/userorders/${id}/request-refund`);

/**
 * ############################################################
 * @param {Market place Users Orders Ends} FormData
 * @returns
 * ############################################################
 */

/** ***
 * #################################################################
 * DISPUTES (2026-08-12) — self-service, customer side.
 * #################################################################
 */

export const createDisputeApi = (dto) => AuthApi().post('/disputes', dto);

export const getMyDisputesApi = (params = {}) => {
	const query = serializeQuery(
		Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''))
	);
	return AuthApi().get(query ? `/disputes/my?${query}` : '/disputes/my');
};

export const getMyDisputeDetailApi = (disputeId) => AuthApi().get(`/disputes/${disputeId}`);

export const addMyDisputeNoteApi = (disputeId, note) => AuthApi().post(`/disputes/${disputeId}/note`, { note });

/**
 * ############################################################
 */

/** ***
 * #################################################################
 * CAREERS — apply/track as the currently logged-in customer (same session
 * as the rest of this app, see careers plan notes). Public browsing lives
 * in RepositoryClient.js's getOpenPositionsApi/getPositionByIdApi.
 * #################################################################
 */

export const applyToPositionApi = (id, coverNote) => AuthApi().post(`/careers/positions/${id}/apply`, { coverNote });

export const getMyApplicationsApi = () => AuthApi().get('/careers/applications/mine');

/**
 * ############################################################
 */

/** *****
 *                      FINTEC-PAYMENTS APP
 * #######################################################################################
 *  ACTIVITIES FOR ALL UTULIZING FINTEC-PAYMENTS_APP starts here
 * #######################################################################################
 */
/** *****
 * #######################################################################################
 *  ACTIVITIES FOR USERS UTILIZING FINTEC-PAYMENTS_APP ends here
 * #######################################################################################
 * --------------------------------------------------------------------------------------------------------------------
 */

/** *Verify Paystack Payment => For Bookings */
export const verifyPaystackPaymentFromFintechService = (formData) => {
	return AuthApi().post(`paystack-payment/verify`, formData);
}; // (Done => Msvs)

/** *Pre-flight check: are the services needed to complete this order type up? */
export const getBookingsCheckoutReadiness = () => {
	return AuthApi().get(`checkout-readiness/bookings`);
};

export const getMarketplaceCheckoutReadiness = () => {
	return AuthApi().get(`checkout-readiness/marketplace`);
};

export const getCheckoutPaymentOptions = () => {
	return AuthApi().get(`checkout-readiness/payment-options`);
};

/** Founder 2026-11-18: how the checkout shows a payment being confirmed ('overlay' | 'inline'); an admin chooses. Display only. */
export const getCheckoutProcessingStyle = () => {
	return AuthApi().get(`checkout-readiness/processing-style`);
};

export const getFoodCheckoutReadiness = () => {
	return AuthApi().get(`checkout-readiness/food`);
};

/** E7 (2026-10-01) — Engineering Services service-booking invoice payment. */
export const getEngineeringCheckoutReadiness = () => {
	return AuthApi().get(`checkout-readiness/engineering`);
};

export const verifyEngineeringBookingPaymentApi = (formData) => {
	return AuthApi().post(`paystack-payment/verify-and-pay-engineering-booking`, formData);
};

/** *****
 *                      BOOKINGS APP
 * #######################################################################################
 * AUTHENTICATED ACTIVITIES FOR USERS UTULIZING BOOKINGS_APP starts here
 * #######################################################################################
 */

/** **Reservations */
/** *Create a new reervation => Done for africanshops */
export const createUserReservations = (formData) => {
	return AuthApi().post(`${API_ENDPOINTS.GET_RESERVATIONS_ROOT_ROUTE}/create-reservation-on-room`, formData);
};

export const createUserReservationsOnRoom = (formData) => {
	return AuthApi().post(`${API_ENDPOINTS.GET_RESERVATIONS_ROOT_ROUTE}/create-reservation-on-room`, formData);
}; // (Done => Msvs)

/** *Update a reservation on payment => Done for africanshops */
export const updateReservationOnMakingPayment = (formData) => {
	/// ${formData?.reservationToPay
	return AuthApi().post(`${API_ENDPOINTS.UPDATE_RESERVATIONS_ON_PAYMENT}`, formData);
};

export const listingReservationUpdateOnPayment = (reservationId, formData) => {
	return AuthApi().put(`${API_ENDPOINTS.UPDATE_RESERVATIONS_ON_PAYMENT}/${reservationId}`, formData);
};

/** *GET USERS-TRIPS  */
export const getUserTrips = () => {
	return AuthApi().get(`${API_ENDPOINTS.GET_USER_TRIPS}`);
}; // (Done => Msvs)

/** *History: my finished (settled and sealed) apartment reservations */
export const getUserSealedTrips = (limit = 50, offset = 0) => {
	return AuthApi().get(`/reservations/get-user-sealed-reservations`, { params: { limit, offset } });
};

export const getUseTripByReservationId = (reservationId) => {
	return AuthApi().get(`${API_ENDPOINTS.GET_USER_SINGLE_TRIP}/${reservationId}`);
}; // (Done => Msvs)

export const cancelReservationApi = (formData) => {
	// reg-166: accepts the id on its own or { reservationId, isPaid }. A PAID stay goes to the cancel-and-refund route (the old route refuses paid ones);
	// before this the stay page passed a bare id here and the request went to .../undefined.
	const reservationId = typeof formData === 'string' ? formData : formData?.reservationId;
	const route = formData?.isPaid ? API_ENDPOINTS.CANCEL_PAID_USER_RESERVATION : API_ENDPOINTS.CANCEL_USER_RESERVATION;
	return AuthApi().put(`${route}/${reservationId}`);
};

export const getUserCancelledTrips = () => {
	return AuthApi().get(`${API_ENDPOINTS.GET_USER_CANCELLED_TRIPS}`);
}; // (Done => Msvs)

export const requestRefundForReservationApi = (cancelledReservationId) => {
	return AuthApi().put(`/bookings/${cancelledReservationId}/request-refund`);
};

/** *inview/user-trip/:listingid */
export const getInViewUseTripByListingId = () => {
	return AuthApi().get(`${API_ENDPOINTS.GET_INVIEW_USER_TRIP}`);
};

/** *****
 * #######################################################################################
 * AUTHENTICATED ACTIVITIES FOR USERS UTILIZING BOOKINGS_APP ends here
 * #######################################################################################
 * --------------------------------------------------------------------------------------------------------------------
 */
/** *****
 *                      FOOD MART APP
 * #######################################################################################
 * AUTHENTICATED ACTIVITIES FOR USERS UTULIZING FOOD-MART_APP starts here
 * #######################################################################################
 */

export const getUserFoodCartApi = () => {
	return AuthApi().get(`${API_ENDPOINTS.GET_FOODCART}`);
};

/** *add a new food menu to FoodCart => Done for africanshops */
export const addToUserFoodCartApi = (formData) => {
	return AuthApi().post(`${API_ENDPOINTS.ADD_TO_FOODCART}`, formData);
};

export const updateUserFoodCartApi = (formData) => {
	return AuthApi().put(`${API_ENDPOINTS.UPDATE_FOODCART_QTY}`, formData);
};

/** Live shipping estimate for the food-cart-review page — server computes the real cost
 * from the authenticated user's actual food cart session, never a client-side guess. */
export const calculateFoodCartShippingApi = (formData) => {
	return AuthApi().post(`${API_ENDPOINTS.CALCULATE_FOOD_CART_SHIPPING}`, formData);
};

/**
 * MANAGE ORDER SECTION
 */

export const payAndPlaceFoodOrderApi = (formData) => {
	// console.log("food cart", formData);
	return AuthApi().post(`${API_ENDPOINTS.CREATE_FOOD_ORDER}`, formData);
}; // (Mcsvs => Done)

/** F28: the Pay click. The server prices the cart and answers OPEN (new), REOPEN (same transaction) or CONFIRMED (already paid: do not open Paystack). */
export const createFoodCheckoutIntentApi = (body) => AuthApi().post(`${API_ENDPOINTS.CREATE_FOOD_CHECKOUT_INTENT}`, body);
export const createMarketplaceCheckoutIntentApi = (body) => AuthApi().post(`${API_ENDPOINTS.CREATE_MARKETPLACE_CHECKOUT_INTENT}`, body);
// F29 3.4: the page names only WHICH record; the server reads the price. The shared pay hook calls these with { cartSessionId, order }.
export const createBookingCheckoutIntentApi = ({ cartSessionId, order }) =>
	AuthApi().post(`${API_ENDPOINTS.CREATE_BOOKING_CHECKOUT_INTENT}`, { reservationId: cartSessionId, name: order?.name, phone: order?.phone, address: order?.address });
/** G1: pay a reservation from the wallet. Only WHICH reservation and the PIN; the server prices it. A needed authenticator code is handled by the shared step-up retry (header), not here. */
export const payBookingFromWalletApi = ({ reservationId, transactionPin, name, phone, address }) =>
	AuthApi().post(`${API_ENDPOINTS.WALLET_CHECKOUT_BOOKING}`, { reservationId, transactionPin, name, phone, address });
/** reg-170: pay a repair invoice from the wallet. Only WHICH booking and the PIN; the server reads the invoice and the workshop. */
export const payEngineeringFromWalletApi = ({ bookingId, transactionPin }) =>
	AuthApi().post(`${API_ENDPOINTS.WALLET_CHECKOUT_ENGINEERING}`, { bookingId, transactionPin });
/** reg-170: a food or marketplace cart. The cart session, the same order the card Pay sends (the server prices it again, trusting none of its figures) and the PIN. */
export const payFoodFromWalletApi = ({ cartSessionId, order, transactionPin }) =>
	AuthApi().post(`${API_ENDPOINTS.WALLET_CHECKOUT_FOOD}`, { cartSessionId, order, transactionPin });
export const payMarketplaceFromWalletApi = ({ cartSessionId, order, transactionPin }) =>
	AuthApi().post(`${API_ENDPOINTS.WALLET_CHECKOUT_MARKETPLACE}`, { cartSessionId, order, transactionPin });
export const walletCheckoutStatusApi = () => AuthApi().get(`${API_ENDPOINTS.WALLET_CHECKOUT_STATUS}`);
export const createEngineeringCheckoutIntentApi = ({ cartSessionId }) =>
	AuthApi().post(`${API_ENDPOINTS.CREATE_ENGINEERING_CHECKOUT_INTENT}`, { bookingId: cartSessionId });
/** F28: asks the server whether the payment has become an order. Safe to repeat. */
export const confirmCheckoutIntentApi = (reference) =>
	AuthApi().post(`${API_ENDPOINTS.CONFIRM_CHECKOUT_INTENT}/${encodeURIComponent(reference)}/confirm`);

export const getUserFoodInvoicesEnpoint = () => AuthApi().get(`${API_ENDPOINTS.GET_USER_FOOD_ORDER_LIST}`); // (Mcsvs => Done)

/** Completed (sealed) food orders — finished orders live here, never in the active list */
export const getUserSealedFoodOrdersEndpoint = () => AuthApi().get('/rcs-food-orders/sealed');

export const getUserFoodInvoicesAndItemsByIdEnpoint = (foodOrderId) => {
	return AuthApi().get(`/rcs-food-orders/${foodOrderId}/view`);
};

/** Which currently-available tables does this paid order's spend qualify for a reservation at? */
export const getEligibleTablesForOrderApi = (foodOrderId) => {
	return AuthApi().get(`/rcs-food-orders/${foodOrderId}/eligible-tables`);
};

/** Reserve a table the order's spend qualified for. */
export const createTableReservationApi = (dto) => {
	return AuthApi().post(`/rcs-food-orders/table-reservations/create`, dto);
};

/** *******#######################################################################################
 * AUTHENTICATED ACTIVITIES FOR USERS UTULIZING FOOD-MART_APP ends here
 * #######################################################################################
 * --------------------------------------------------------------------------------------------------------
 */
/** *****
 *                      COMMODITY MARKETPLACE APP
 * #######################################################################################
 * AUTHENTICATED ACTIVITIES FOR USERS UTULIZING MARKET-PLACE CART starts here
 * #######################################################################################
 */
/** *Get my cart */
export const getUserShoppingCart = () => {
	return AuthApi().get(`${API_ENDPOINTS.GET_MY_CART}`);
};
export const getUserShoppingCartForAuthAndGuest = () => {
	// console.log("USER_ID_CART___SESSION", userId)userId
	return AuthApi().get(`${API_ENDPOINTS.GET_MY_CART}`);
	/// ${userId}view-cart-session
}; // (Msvs => Done)

/** *add a new marketplace Cart => Done for africanshops */
export const addToUserCommodityCartApi = (formData) => {
	// console.log("food cart", formData);
	return AuthApi().post(`${API_ENDPOINTS.ADD_TO_CART}`, formData);
}; // (Msvs => Done)

/** Update-decrease commodity cart quantity */
export const updateCommodityCartQtyApi = (formData) => {
	// console.log("food cart", formData);
	return AuthApi().put(`${API_ENDPOINTS.UPDATE_CART_QTY}`, formData);
};
/** remove commodity from cart */
export const removeCommodityFromCartApi = (formData) => {
	// console.log("food cart", formData);
	return AuthApi().put(`${API_ENDPOINTS.REMOVE_CART_ITEM}`, formData);
};

/**
 * Wishlist (2026-09-27, customer-10). userId is never sent -- resolved
 * server-side from the auth token on every route.
 */
export const getMyWishlistApi = () => AuthApi().get(`${API_ENDPOINTS.GET_MY_WISHLIST}`);
export const addToWishlistApi = (productId) => AuthApi().post(`/wishlist/${productId}`);
export const removeFromWishlistApi = (productId) => AuthApi().delete(`/wishlist/${productId}`);
export const getWishlistItemStatusApi = (productId) => AuthApi().get(`/wishlist/${productId}/status`);

/**
 * Create a product review (2026-09-27, customer-9) -- purchase-gated
 * server-side; a 403 here means the caller hasn't bought this product.
 */
/** Food menu reviews: may this customer review the dish, and post the review (order-gated server-side) */
export const canReviewFoodMenuApi = (menuId) => AuthApi().get(`/food-menu-reviews/${menuId}/can-review`);
export const createFoodMenuReviewApi = (reviewData) => AuthApi().post('/food-menu-reviews', reviewData);

export const createProductReviewApi = (reviewData) =>
	AuthApi().post(`${API_ENDPOINTS.CREATE_PRODUCT_REVIEW}`, reviewData);

/**
 * MANAGE ORDER SECTION
 */

export const payAndPlaceOrderApi = (formData) => {
	return AuthApi().post(`${API_ENDPOINTS.PAY_AND_PLACE_ORDER}`, formData);
};

/** Live shipping estimate for the cart-review page — server computes real per-shop
 * cost from the authenticated user's actual cart, never trust a client-side guess. */
export const calculateCartShippingApi = (formData) => {
	return AuthApi().post(`${API_ENDPOINTS.CALCULATE_CART_SHIPPING}`, formData);
};

/**
 * MANAGE USER WALLET
 * LOGIS
 */

export const getUserWalletAccountApiDetails = () => AuthApi().get('/users/accounts/get-account-details');

export const updateUserAccountBankDetails = (userAccountFormData) =>
	AuthApi().put(`/users/accounts/update-user-account`, userAccountFormData);

export const GenerateUserAccountBankDetails = () => AuthApi().post(`/users/accounts/generate-user-account`);

export const userWithdrawRequestApi = (withdrawFormData) =>
	AuthApi().post('/users/accounts/place-withdrawal', withdrawFormData);

// export const updateUserAccountBankDetails = (userAccountFormData) =>
// AuthApi().post(`/users/account/update-user-account`, userAccountFormData);
/** *****
 *                      FOOD MART APP
 * #######################################################################################
 * AUTHENTICATED ACTIVITIES FOR USERS UTULIZING MARKET-PLACE CART  ends here
 * #######################################################################################
 * --------------------------------------------------------------------------------------------------------------------
 */

/** List this user's active sessions/devices — GET /auth-user/sessions */
export const getSessionsApi = () => AuthApi().get('/auth-user/sessions');

/** Revoke a specific session on the server — DELETE /auth-user/sessions/:sessionId */
export const revokeSessionApi = (sessionId) => AuthApi().delete(`/auth-user/sessions/${sessionId}`);

/** Generate (or fetch, if already set) this user's own referral code + links — GET /auth-user/loggedin/referral-links */
export const getUserReferralLinksApi = () => AuthApi().get('/auth-user/loggedin/referral-links');

/** This user's own referral revenue-share accruals — shallow (date/type/amount only) — GET /auth-user/loggedin/referrals/accruals */
export const getUserReferralAccrualsApi = (page = 1, limit = 20) =>
	AuthApi().get(`/auth-user/loggedin/referrals/accruals?page=${page}&limit=${limit}`);

/** Revoke every other session, keeping the current one — DELETE /auth-user/sessions/all */
export const revokeAllSessionsApi = () => AuthApi().delete('/auth-user/sessions/all');

// Users Logout functionality  usersproducts
export const logOut = () => {
	if (typeof window !== 'undefined') {
		// remove logged in user's cookie and redirect to login page 'authUserCookie', state.user, 60 * 24
		try {
			AuthApi()
				.post(`/logout`)
				.then((response) => {});

			window.location.reload();
		} catch (error) {
			console.log(
				'SereverError',
				error?.response && error?.response?.data?.message ? error?.response?.data?.message : error?.message
			);
		}

		Cookies.remove('authClientUserToken');
		Cookies.remove('authClientUserInfo');
		localStorage.removeItem('authClientUserInfo');
		localStorage.clear();
	}
};

/** **Main user logout logic */
export const userLogOutCall = () => {
	if (typeof window !== 'undefined') {
		try {
			/** Fuse admin starts */
			resetSessionForShopUsers();

			Cookies.remove('marketplace_jwt_auth_credentials');
			/** *Fuse admin ends */

			Cookies.remove('authUserInfo');
			Cookies.remove('isloggedin');
			Cookies.remove('_auth');
			Cookies.remove('_auth_state');
			Cookies.remove('_auth_type');
			Cookies.remove('_auth_storage');
			Cookies.remove('_ga');
			Cookies.remove('_ga_WJH9CH067R');
			Cookies.remove('SLG_G_WPT_TO');
			Cookies.remove('ADMIN_AFSP_Show_Hide_tmp_Lead');
			Cookies.remove('ADMIN_AFSP_Show_Hide_tmp_Lead_ARC');

			localStorage.removeItem('marketplace_jwt_auth_credentials');
			localStorage.clear();

			// Cookies.set(
			//   'ADMIN_AFSP_Show_Hide_tmp_Lead',
			//   JSON.stringify(response?.data?.accessToken),
			//   '1h'
			// );

			// window.location.reload(false);
		} catch (error) {
			console.log(error);
		}
	}
};

/**
 * ############################################################
 * @param {Inspection Schedules Routes starts} FormData
 * @returns
 * ############################################################
 */

/** *Create Inspection Schedule */
export const createInspectionScheduleApi = (formData) => {
	return AuthApi().post(`${API_ENDPOINTS.CREATE_INSPECTION_SCHEDULE}`, formData);
};

/** *Time slots already held on a home for one day (YYYY-MM-DD) */
export const getViewingAvailabilityApi = (propertyId, date) => AuthApi().get(`/inspection-schedules/availability/${propertyId}`, { params: { date } });

/** *View My Inspection Schedules */
export const getMyInspectionSchedulesApi = () => {
	return AuthApi().get(`${API_ENDPOINTS.GET_MY_INSPECTION_SCHEDULES}`);
};

/** *View My Inspection Schedules on Calendar */
export const getMyInspectionSchedulesOnCalendarApi = (startDate, endDate) => {
	const params = new URLSearchParams();

	if (startDate) params.append('startDate', startDate);

	if (endDate) params.append('endDate', endDate);

	return AuthApi().get(`${API_ENDPOINTS.GET_MY_INSPECTION_SCHEDULES_CALENDAR}?${params.toString()}`);
};

/** *Cancel Inspection Schedule */
export const cancelInspectionScheduleApi = (scheduleId, reason) => {
	return AuthApi().delete(`${API_ENDPOINTS.CANCEL_INSPECTION_SCHEDULE}/${scheduleId}`, {
		data: { reason }
	});
};

/** *Reschedule Inspection */
export const rescheduleInspectionApi = (scheduleId, formData) => {
	return AuthApi().put(`${API_ENDPOINTS.RESCHEDULE_INSPECTION}/${scheduleId}`, formData);
};

/**
 * ############################################################
 * @param {Inspection Schedules Routes ends} FormData
 * @returns
 * ############################################################
 */

/**
 * ############################################################
 * @param {Realestate Offers Routes starts} FormData
 * @returns
 * ############################################################
 */

/** *Create Property Offer/Bid */
export const createPropertyOfferApi = (formData) => {
	return AuthApi().post(`${API_ENDPOINTS.CREATE_PROPERTY_OFFER}`, formData);
};

/** *View All User Offers with Pagination */
export const getMyOffersApi = (page = 1, limit = 10) => {
	return AuthApi().get(`${API_ENDPOINTS.GET_MY_OFFERS}?page=${page}&limit=${limit}`);
};

/** *Upgrade/Update Offer Bid */
export const updateOfferBidApi = (offerId, formData) => {
	return AuthApi().put(`${API_ENDPOINTS.UPDATE_OFFER_BID}/${offerId}`, formData);
};

/** *Saved homes (favorites) and alerts (saved searches, followed estates) */
export const getMyAcquisitionsApi = () => AuthApi().get(API_ENDPOINTS.MY_ACQUISITIONS, { params: { limit: 50, offset: 0 } });
export const getMyFavoritesApi = () => AuthApi().get(API_ENDPOINTS.PROPERTY_FAVORITES);
export const addFavoriteApi = (propertyId) => AuthApi().post(`${API_ENDPOINTS.PROPERTY_FAVORITES}/${propertyId}`);
export const removeFavoriteApi = (propertyId) => AuthApi().delete(`${API_ENDPOINTS.PROPERTY_FAVORITES}/${propertyId}`);
export const getMyAlertsApi = () => AuthApi().get(API_ENDPOINTS.PROPERTY_ALERTS);
export const createAlertApi = (body) => AuthApi().post(API_ENDPOINTS.PROPERTY_ALERTS, body);
export const markAlertSeenApi = (alertId) => AuthApi().put(`${API_ENDPOINTS.PROPERTY_ALERTS}/${alertId}/seen`);
export const deleteAlertApi = (alertId) => AuthApi().delete(`${API_ENDPOINTS.PROPERTY_ALERTS}/${alertId}`);

/** *Accept the seller's counter offer */
export const acceptCounterOfferApi = (offerId) => {
	return AuthApi().put(`${API_ENDPOINTS.ACCEPT_COUNTER_OFFER}/${offerId}`);
};

/** *Withdraw Offer */
export const withdrawOfferApi = (offerId) => {
	return AuthApi().delete(`${API_ENDPOINTS.WITHDRAW_OFFER}/${offerId}`);
};

/** *Upload a supporting document/photo for an offer (base64 data URI in, Cloudinary url out) */
export const uploadOfferAttachmentApi = (base64) => {
	return AuthApi().post(`${API_ENDPOINTS.UPLOAD_OFFER_ATTACHMENT}`, { base64 });
};

/**
 * ############################################################
 * @param {Realestate Offers Routes ends} FormData
 * @returns
 * ############################################################
 */

/**
 * ############################################################
 * @param {User Addresses CRUD Routes starts} FormData
 * @returns
 * ############################################################
 */

/** *Create User Address */
export const createUserAddressApi = (formData) => {
	return AuthApi().post(`/auth-user/addresses`, formData);
};

/** *Get All User Addresses */
export const getUserAddressesApi = () => {
	return AuthApi().get(`/auth-user/addresses`);
};

/** *Get Single Address */
export const getSingleUserAddressApi = (addressId) => {
	return AuthApi().get(`/auth-user/addresses/${addressId}`);
};

/** *Update User Address */
export const updateUserAddressApi = (addressId, formData) => {
	return AuthApi().put(`/auth-user/addresses/${addressId}`, formData);
};

/** *Delete User Address */
export const deleteUserAddressApi = (addressId) => {
	return AuthApi().delete(`/auth-user/addresses/${addressId}`);
};

/** *Set Default Address */
export const setDefaultUserAddressApi = (addressId) => {
	return AuthApi().put(`/auth-user/addresses/${addressId}/set-default`);
};

/**
 * ############################################################
 * @param {User Addresses CRUD Routes ends} FormData
 * @returns
 * ############################################################
 */

/**
 * ############################################################
 * @param {Engineering Services — Registered Machines + Service Bookings Routes starts (Phase E6c)} FormData
 * @returns
 * ############################################################
 */

/** *Register a machine (customer-owned, not the shop) */
export const createRegisteredMachineApi = (formData) => {
	return AuthApi().post(`/engineering/my-machines`, formData);
};

/** *Update a registered machine */
export const updateRegisteredMachineApi = (machineId, formData) => {
	return AuthApi().put(`/engineering/my-machines/${machineId}`, formData);
};

/** *Delete a registered machine */
export const deleteRegisteredMachineApi = (machineId) => {
	return AuthApi().delete(`/engineering/my-machines/${machineId}`);
};

/** *Get all of the current user's registered machines */
export const getMyRegisteredMachinesApi = () => {
	return AuthApi().get(`/engineering/my-machines`);
};

/** *Get a single registered machine by id */
export const getRegisteredMachineByIdApi = (machineId) => {
	return AuthApi().get(`/engineering/my-machines/${machineId}`);
};

/** *Book a service against one of the current user's registered machines */
export const createServiceBookingApi = (formData) => {
	return AuthApi().post(`/engineering/bookings`, formData);
};

/** *Get all of the current user's own service bookings (Phase E6d) */
export const getMyServiceBookingsApi = () => {
	return AuthApi().get(`/engineering/my-bookings`);
};

/** *History: my finished (settled and sealed) service bookings */
export const getMySealedServiceBookingsApi = (limit = 50, offset = 0) => {
	return AuthApi().get(`/engineering/my-bookings/sealed`, { params: { limit, offset } });
};

/** *Get a single service booking (customer-owned) */
export const getServiceBookingByIdApi = (bookingId) => {
	return AuthApi().get(`/engineering/bookings/${bookingId}`);
};

/** *Get the repair job for a booking (null until the shop has logged one) */
export const getRepairJobForBookingApi = (bookingId) => {
	return AuthApi().get(`/engineering/bookings/${bookingId}/repair-job`);
};

/** *Cancel one of the current user's own service bookings */
export const cancelServiceBookingApi = (bookingId, cancellationReason) => {
	return AuthApi().put(`/engineering/bookings/${bookingId}/cancel`, { cancellationReason });
};

/**
 * ############################################################
 * @param {Engineering Services — Registered Machines + Service Bookings Routes ends} FormData
 * @returns
 * ############################################################
 */

/**
 * F30: authenticator set-up and the step-up approval. A PLAIN client: no refresh-and-logout interceptor, because a wrong code answers 401
 * and must show "wrong code", not end the session.
 */
export function PlainAuthApi() {
	return axios.create({ baseURL: baseUrl, headers: { 'Content-Type': 'application/json', userauthcredential: `${getAdminAccessToken()}` } });
}

export const setup2fa = () => PlainAuthApi().post('/auth-user/2fa/setup');
export const confirm2fa = (totpCode) => PlainAuthApi().post('/auth-user/2fa/confirm', { totpCode });
export const disable2fa = ({ password, totpCode }) => PlainAuthApi().delete('/auth-user/2fa', { data: { password, totpCode } });
export const setProtectAll = (enabled) => PlainAuthApi().put('/auth-user/2fa/protect-all', { enabled });
export const verifyStepUp = ({ challengeId, code }) => PlainAuthApi().post('/user/step-up/verify', { challengeId, code });

/** Help requests (reg-090). Each one is the signed-in user's own; the server checks. */
export const createSupportTicket = (data) => AuthApi().post('/support-tickets', data);
export const mySupportTickets = () => AuthApi().get('/support-tickets/my', { params: { limit: 30 } });
export const supportTicket = (id) => AuthApi().get(`/support-tickets/${id}`);
export const replySupportTicket = (id, body) => AuthApi().post(`/support-tickets/${id}/reply`, { body });

/** launch-75: a signed-in buyer registers interest in an estate (interest only, no money). The buyer id comes from the token. */
export const registerEstateInterestApi = (slug, data) => AuthApi().post(`/real-estate/estates/${encodeURIComponent(slug)}/interest`, data);
export const getMyEstateInterestsApi = () => AuthApi().get('/real-estate/estates/interest/mine');

/** launch-75: the buyer's chat with the company that listed a home. The buyer id comes from the token. */
export const getMyConversationsApi = () => AuthApi().get('/real-estate/enquiries/mine');
export const getPlansApi = (propertyId) => AuthApi().get('/real-estate/acquisitions/plans', { params: { propertyId } });
export const getMyEnquiryApi = (propertyId) => AuthApi().get(`/real-estate/enquiries/property/${propertyId}`);
export const sendEnquiryApi = ({ propertyId, ...body }) => AuthApi().post(`/real-estate/enquiries/property/${propertyId}`, body);

/** reg-250: the signed-in buyer's estate viewings. */
export const bookEstateViewingApi = (data) => AuthApi().post('/real-estate/viewings', data);
export const getMyEstateViewingsApi = () => AuthApi().get('/real-estate/viewings/mine');
export const cancelEstateViewingApi = (id) => AuthApi().put(`/real-estate/viewings/${id}/cancel`);

/** Empty the signed-in buyer's marketplace cart (reg-358). The server clears the caller's own cart whatever the id in the path. */
export const clearCommodityCartApi = () => AuthApi().put('/cart-session/all/clear-cart');

/** reg-431: photos of the items, taken when the order was handed over. */
export const getDeliveryProofApi = (orderId) => AuthApi().get(`/user-orders/${orderId}/delivery-proof`);
export const answerDeliveryProofApi = (orderId, answer) => AuthApi().put(`/user-orders/${orderId}/delivery-proof/answer`, { answer });
export const allowBuyerPhotoApi = (orderId, allowed) => AuthApi().put(`/user-orders/${orderId}/delivery-proof/buyer-photo`, { allowed });

/** Bulk requests (reg-329): one buyer asks for more than one seller has. */
export const getBulkGoodsApi = () => AuthApi().get('/bulk-requests/goods');
export const getMyBulkRequestsApi = (cursor) => AuthApi().get('/bulk-requests', { params: cursor ? { cursor } : {} });
export const getMyBulkRequestApi = (id) => AuthApi().get(`/bulk-requests/${id}`);
export const createBulkRequestApi = (dto) => AuthApi().post('/bulk-requests', dto);
export const cancelBulkRequestApi = (id) => AuthApi().put(`/bulk-requests/${id}/cancel`, {});
/** Stands in for the payment on a developer's computer; the server refuses it everywhere else. */
export const pretendPayBulkRequestApi = (id) => AuthApi().post(`/bulk-requests/${id}/pretend-payment`, {});

/** Farms and mines the signed-in buyer follows (reg-441). Private to the buyer. */
export const getMyFollowedProducersApi = () => AuthApi().get('/agro-map/following');
export const followProducerApi = (id, follow) => (follow ? AuthApi().post(`/agro-map/producers/${id}/follow`, {}) : AuthApi().delete(`/agro-map/producers/${id}/follow`));
