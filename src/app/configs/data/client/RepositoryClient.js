import axios from 'axios';
// const Cookies = require('js-cookie');
import { API_ENDPOINTS } from './serverEndpoints/endpoints';

/**
 * ####MAIN ENDPOINTS STARTS
 */
/** ****Digital Ocean : Curent Production Main server */

const baseDomain = import.meta.env.VITE_API_BASE_URL_PROD; /** production & dev */

/** ##############################
 * ####MAIN ENDPOINTS ENDS
 ################################## */

export const customHeaders = {
	Accept: 'application/json'
};

export const baseUrl = `${baseDomain}`;

export function Api() {
	const Api = axios.create({
		baseURL: baseUrl,
		headers: customHeaders
	});

	return Api;
}

export const serializeQuery = (query) => {
	return Object.keys(query)
		.map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(query[key])}`)
		.join('&');
};

/** **********************************************************************************************
 * START: USER AUTHENTICATION OPERATIONS
 * Gateway endpoints for User authentications functionality
 *********************************************************************************************** */

export const preSignUp = (formData) => Api().post('/authuser/pre-signup', formData);

// Referral capture (2026-09-04) — the gateway reads adminref/merchantref/usersref
// as QUERY params on this exact POST (see userauthclient.controller.ts), not from
// the request body, so a referral code embedded in formData.referral has to be
// re-attached here as a query string rather than sent as part of the payload.
export const preSignUpWithOtp = (formData) => {
	const { referral, ...body } = formData ?? {};
	const qs = referral ? `?${serializeQuery(referral)}` : '';
	return Api().post(`/auth-user/pre-signup-with-otp${qs}`, body);
}; // (Msvs => Done)

export const preUserRegistration = (formData) => Api().post('/authuser/register-preuser', formData);

export const preUserRegistrationWithOtp = (formData) => Api().post('/auth-user/otp-register-preuser', formData); // (Msvs => Done)

/** **UN-AUTHENTICATED USER Forgot_PAss FLOW STARTs */
export const clientForgotPassword = (formData) => Api().post('/authuser/forgot-password', formData);

export const clientResetPassword = (formData) => Api().post('/authuser/reset-password ', formData);

export const clientForgotPasswordWithOtp = (formData) => Api().post('/auth-user/forgot-password/with-otp', formData); // (Done => Mcsvs)

export const clientResetPasswordFromOtp = (formData) => Api().post('/auth-user/reset-password/from-otp ', formData); // (Done => Mcsvs)
/** **UN-AUTHENTICATED USER Forgot_PAss FLOW ENDS */

// /reset-password
export const clientSigin = (formData) => Api().post('/auth-user/login', formData); // (Done => Mcsvs)
/** F30: second step of sign-in for an account with the authenticator on (6-digit code or a backup code). */
export const verify2faLogin = ({ tempToken, totpCode }) => Api().post('/auth-user/2fa/verify', { tempToken, totpCode });

export const clientRegister = (formData) => Api().post('/authuser/register', formData);
/** **********************************************************************************************
 * END: USER AUTHENTICATION OPERATIONS
 *********************************************************************************************** */

/** **********************************************************************************************
 * CAREERS — public browsing (no auth). See RepositoryAuthClient.js for apply/my-applications.
 *********************************************************************************************** */
export const CAREERS_PAGE_SIZE = 12;

export const getOpenPositionsApi = (page = 1) =>
	Api().get(`/careers/positions?limit=${CAREERS_PAGE_SIZE}&offset=${(page - 1) * CAREERS_PAGE_SIZE}`);

export const getPositionByIdApi = (id) => Api().get(`/careers/positions/${id}`);

/** **********************************************************************************************
 * LEGAL DOCUMENTS — public, unauthenticated fetch-by-key. Deliberately not
 * the legacy getApiPrivacies/getApiTerms below (/privacies/clientpricacy,
 * /privacies/terms) — those predate the microservices split and don't
 * resolve against the current gateway. Same route civic-web/admin-web use.
 *********************************************************************************************** */
export const getLegalDocumentByKeyApi = (key) => Api().get(`/corporate-cms/legal/${key}`);

/** Business feed, public read: a shop's statuses that are still within their 24 hours. */
export const getStoreStatusesApi = (shopId) => Api().get(`/feed/shops/${shopId}/statuses`);

/** Business feed, public read: one shop's published posts, newest first (limit 50 max). */
export const getStoreFeedApi = (shopId, params = {}) => Api().get(`/feed/shops/${shopId}/posts`, { params });

// GET AUTHENTICATE USER WITH TOKEN REQUES

// SHopPlans Routes
export const getShopPlans = () => Api().get('/shopplans');
export const getShopPlanById = (id) => Api().get(`/shopplans/${id}`);

//= ===========================================Client login end========================================================//

//= =======================================Blog Post Routes ends==============================================
export const getAfPosts = () => Api().get('/posts');
export const getAfPostById = (id) => Api().get(`/posts/${id}`);

export const getAfPostsByCategory = (category) => Api().get(`/posts/category/${category}`);
//= ============================================Blog Post Routes ends==============================================
//= =======================================Market Routes
export const getAfMarkets = () => Api().get('/markets');
export const getMarketById = (id) => Api().get(`/markets/${id}`);
export const getMarketsByStateId = (id) => Api().get(`/markets/states/${id}`);
export const getMarketsByLgaId = (id) => Api().get(`/markets/in-state/${id}/operational`); // (Mcsvs => Done)

// export const updateMarketById = (id, marketFormData) =>
//   authApi().put(`/markets/${id}`, marketFormData);

// export const createMarket = (marketFormData) =>
//   authApi().post('/markets', marketFormData);
//= =========================================Market Routes end==========================================================//
// ###############################################################################
//= =======================================L.G.As  Routes starts
export const getLgasByStateId = (sid) => Api().get(`/buz-lgas/in-state/${sid}/operational`); // (Mcsvs => Done)
export const getDistrictsByLgaId = (lid) => Api().get(`/buz-districts/in-lga/${lid}/operational`);

// ###############################################################################
//= =======================================States Toutes
export const getBStates = () => Api().get('/buzstates');
export const getStateById = (id) => Api().get(`/buzstates/${id}/operational`);
export const getStateByCountryId = (cid) => Api().get(`/buzstates/in-country/${cid}/operational`); // (Mcsvs => Done)
//= ========================================States Toutes end===========================================================//

//= =======================================Countries Routes
export const getBCountries = () => Api().get('/buzcountries');
export const getBOperationalCountries = () => {
	return Api().get('/buzcountries/operational');
};
export const getCountryById = (id) => Api().get(`/buzcountries/${id}`);

//= ========================================Countries Routes===========================================================//

// Tradehubs Routes
export const getTradehubs = () => Api().get('/tradehubs');
export const getTradehubById = (id) => Api().get(`/tradehubs/${id}`);

// Product Categories Routes
export const getProdCats = () => Api().get('/categories'); // (Msvs => Done)
export const getFeaturedProdCats = () => Api().get('/categories/featured/product-category');
export const getProdCatById = (id) => Api().get(`/categories/${id}`);

// Post Categories Routes
export const getPostCategories = () => Api().get('/postcats');
// export const getProdCatById = (id) => Api().get(`/productcats/${id}`);

// Market Categories Routes
export const getServerMarketCategories = () => Api().get('/marketcategories');
export const getFeaturedMarketCategories = () => Api().get('/marketcategories/featured/marketcategory');

// Gender Routes
export const getApiGenders = () => Api().get('/genders');

//= =======================================Product Routes===============================================================

export const getProducts = (
	name = '',
	pageNumber = '',
	seller = '',
	category = '',
	order = '',
	min = 0,
	max = 0,
	rating = 0
) =>
	Api().get(
		`/clientusersproducts?name=${name}&pageNumber=${pageNumber}&seller=${seller}&category=${category}&min=${min}&max=${max}&rating=${rating}&order=${order}`
	);

export const getAllProducts = (filters = {}) => {
	// Api().get(`/products`);
	const queryString = serializeQuery(filters);
	const url = queryString ? `/products?${queryString}` : `/products`;
	return Api().get(url);
}; // (Msvs => Done)

export const getProductById = (id) => Api().get(`/products/${id}/view`);
export const getProductByCategory = (category) => Api().get(`/clientusersproducts/category/${category}`);
export const getUserCartProductsById = (payload) => Api().get(`/clientusersproducts/cart?${payload}`);

/** Food menu reviews -- public read (2026-10-02) */
export const getFoodMenuReviews = (menuId) => Api().get(`/food-menu-reviews/${menuId}`);

/** Product reviews -- public read, no auth needed (2026-09-27, customer-9) */
export const getProductReviews = (productId) => Api().get(`/reviews/${productId}`);

//= =========================Get Markets Routes=====================================
export const getApiMarkets = () => Api().get(`/markets`);

export const getApiMarketByStateId = (id) => Api().get(`/markets/states/${id}`);
// ${payload}
export const getApiMarketByStateIdAndSearch = (id) => Api().get(`/markets/querystates/${id}`);

export const getApiMarketsByMarketCateory = (id) => Api().get(`/markets/category/${id}`);
// ##### In--Review
export const getApiMarketsByMarketCateoryAndSerach = (id) => Api().get(`/markets/querycategory/${id}`);
// #####
//= =========================Get Shop Routes Starts=====================================
export const getApiShopsByMarketId = (id) => Api().get(`/shops/marketshops/${id}`);

export const getApiShopsByMarketIdAndQuery = (id) => Api().get(`/shops/querymarketshops/${id}`);

export const getShopAndProductById = (id) => Api().get(`/shops/market/shop/${id}`);

export const getQueryShopProductsById = (id) => Api().get(`/shops/market/queryshopproducts/${id}`);

// --get all shops/vendors---//
export const getApiVendors = () => Api().get(`/shops`);

export const getApiFindOrSearchVendors = (payload) => Api().get(`/shops/findorquery${payload}`);

export const getShopsByHubs = (hub) => Api().get(`/shops/byhubs/${hub}`);
export const getQueryShopsByHubs = (hub) => Api().get(`/shops/querybyhubs/${hub}`);

//= =========================Get Shop Routes Starts ends=====================================

// --trac; user otders---//
export const trackUserOrderStatus = (orderId = '', billingmail = '') =>
	Api().get(`/userorders/track-order?orderId=${orderId}&billingmail=${billingmail}`);

//= =========================Get Frequenlt Asked Questions and answers Routes=====================================
export const getApiFaqs = () => Api().get(`/faqs`);

// --get all Promotions and features banners and promotions---//
export const getApiBanners = () => Api().get(`/banners`);

export const getApiIsHomeSliderBanners = () => Api().get(`/banners/homesliders`);

export const getApiShopBanners = () => Api().get(`/shops/shopspromotions`);

export const getApiAboutusBanners = () => Api().get(`/banners/aboutusbanner`);

export const getApiBecomeVendorBanners = () => Api().get(`/banners/becomevendor`);

//= =========================Get Legal/Advocacy Orientedd Routes=====================================
export const getApiPrivacies = () => Api().get(`/privacies/clientpricacy`);

//= =========================Get Legal/Advocacy Orientedd Routes=====================================
export const getApiTerms = () => Api().get(`/privacies/terms`);

//= =========================Get Legal/Advocacy Orientedd Routes=====================================
export const getApiFeaturedPartners = () => Api().get(`/partners`);

//= =========================Get Our Leaders Routes=====================================
export const getOurTeam = () => Api().get(`/admin/our-leaders`);

/** ===============================================================================================
 * MARKET-PLACE ROUTES LISTED BELOW STARTS
 ================================================================================================== */
export const getMyMarketplaceCartApi = (userId) => Api().get(`/foodmarts/get-user-cart/${userId}`);

/** ===============================================================================================
 * FOOD MART ROUTES LISTED BELOW STARTS
 ================================================================================================== */

export const getAllFoodMarts = (filters = {}) => {
	const queryString = serializeQuery(filters);
	const url = queryString ? `/food-marts?${queryString}` : `/food-marts`;
	return Api().get(url);
}; // (Mcsvs => Done)
export const getFoodMartMenuApi = (rcsId) => Api().get(`/food-marts/${rcsId}/view`); // (Mcsvs => Done)

export const getRcsFoodMartMenuItemsApi = (rcsId, params = {}) => {
	const queryString = serializeQuery(params);

	return Api().get(`/rcs-menu/${rcsId}/menus${queryString ? `?${queryString}` : ''}`);
}; // (Mcsvs => Done)

export const getFoodMartSingleMenuItemApi = (rcsId, menuSlug) =>
	Api().get(`/rcs-menu/foodmart/${rcsId}/menu/${menuSlug}/view`); // (Mcsvs => Done)

export const getMyFoodCartpi = () => {
	/// get-user-cart/${userId}  userId
	return Api().get(`/rcs-cart-session`);
}; // (Mcsvs => Done)
/** ======================================================================================================
 * FOOD MART ROUTES LISTED ENDS HERE 
 ========================================================================================================= */

/** =====================================================================================================
 * BOOKINGS ROUTES LISTED BELOW STARTS
 ===================================================================================================== */
/** Public shop and market search (reg-109). */
export const searchShopsApi = (params = {}) => Api().get('/directory/shops', { params });
export const searchMarketsApi = (params = {}) => Api().get('/directory/markets', { params });

export const getAllBookingsPropertyApi = (filters = {}) => {
	const queryString = serializeQuery(filters);
	const url = queryString ? `/bookings/get-listings?${queryString}` : `/bookings/get-listings`;
	return Api().get(url);
}; // (Done => Mcsvs)

export const getBookingPropertyApi = (bookingPropId) => Api().get(`/bookings/guest-listing/${bookingPropId}/view`); // (Done => Mcsvs)

export const getUserReservationsByListingId = (listingId) => {
	return Api().get(`${API_ENDPOINTS.GET_RESERVATIONS_BY_LISTING_ID}/${listingId}/confirm-free-dates`);
}; // (Done => Mcsvs)

export const getUserReservationsByRoomId = (roomId) => {
	return Api().get(`${API_ENDPOINTS.GET_RESERVATIONS_BY_LISTING_ID}/on-room/${roomId}/confirm-free-dates`);
}; // (Done => Mcsvs)

export const getAllAmenitiesApi = () => {
	// const queryString = serializeQuery(filters);
	const url = `/bookings/all/amenities`;
	return Api().get(url);
}; // (Done => Mcsvs)

/** ====================================================================================================
 * BOOKINGS ROUTES LISTED ENDS HERE 
 ====================================================================================================== */

/** =====================================================================================================
 * ESTATES-PROPERTIES ROUTES LISTED BELOW STARTS
 ===================================================================================================== */
/** launch-75 Estates: approved estates only, public, whitelisted fields (never title documents). */
/** launch-75: the companies with public homes, nearest first when a point is given. */
export const getListingMerchantsApi = (params = {}) => Api().get('/estate-properties/merchants', { params });
export const getEstatesApi = (filters = {}) => {
	const queryString = serializeQuery(filters);
	return Api().get(queryString ? `/real-estate/estates?${queryString}` : '/real-estate/estates');
};
export const getEstateApi = (slug) => Api().get(`/real-estate/estates/${encodeURIComponent(slug)}`);

export const getAllEstatessPropertyApi = (filters = {}) => {
	const queryString = serializeQuery(filters);
	const url = queryString ? `/estate-properties/get-listings?${queryString}` : `/estate-properties/get-listings`;
	return Api().get(url);
	// return  Api().get("/estate-properties/get-listings");
};
export const getEstatePropertyApi = (estatePropId) =>
	Api().get(`/estate-properties/guest-listing/${estatePropId}/view`);
/** ====================================================================================================
 * ESTATES-PROPERTIES ROUTES LISTED ENDS HERE
 ====================================================================================================== */

/** AgroTerraYield map (reg-441): farms and licensed mines by country, state and LGA. Public. */
export const getAgroRegionsApi = (params) => Api().get('/agro-map/regions', { params });
export const getAgroProducersApi = (params) => Api().get('/agro-map/producers', { params });
export const getAgroProducerApi = (id) => Api().get(`/agro-map/producers/${id}`);

/** =====================================================================================================
 * ENGINEERING SERVICES ROUTES LISTED BELOW STARTS — public shop directory,
 * no auth needed to browse (registering a machine / booking is authenticated,
 * see RepositoryAuthClient.js).
 ===================================================================================================== */
export const getEngineeringShopsApi = (specialty) => {
	const url = specialty ? `/engineering/lookups/shops?specialty=${specialty}` : `/engineering/lookups/shops`;
	return Api().get(url);
};
export const getEngineeringShopByIdApi = (shopId) => Api().get(`/engineering/lookups/shops/${shopId}`);
/** *Machine-type taxonomy lookup (public, Phase E6c) — powers the register-a-machine autocomplete. */
export const getMachineTypesApi = (category) => {
	const url = category
		? `/engineering/lookups/machine-types?category=${category}`
		: `/engineering/lookups/machine-types`;
	return Api().get(url);
};
/** =====================================================================================================
 * ENGINEERING SERVICES ROUTES LISTED ENDS HERE
 ===================================================================================================== */

/** =====================================================================================================
 * MERCHANT ROUTES LISTED BELOW STARTS
 ===================================================================================================== */
export const getMerchantPreviewApi = (merchantId) => Api().get(`/auth-merchant/get-merchant/${merchantId}/preview`); // (Done => Mcsvs)
/** ====================================================================================================
 * MERCHANT ROUTES LISTED ENDS HERE
 ====================================================================================================== */

/** =====================================================================================================
 * APPLICATION SETTINGS ROUTES LISTED BELOW STARTS
 ===================================================================================================== */
export const getUserAppSettingApi = () => Api().get(`/application-settings/public/get-user-app-setting`); // (Done => Mcsvs)

/** =====================================================================================================
 * APPLICATION SETTINGS ROUTES LISTED BELOW ENDS
 ===================================================================================================== */

/** Public single-shop shipping estimate (server prices it: route table + distance) — used on the product page. */
export const getProductShippingEstimateApi = (body) => Api().post('/buzshipping/calculate', body);

/** reg-250: the open viewing times of a published estate or listing. targetType is 'estate' or 'property'. */
export const getOpenViewingTimesApi = (targetType, id) =>
	Api().get(`/real-estate/viewing-calendars/${targetType}/${encodeURIComponent(id)}/open?days=62`);
