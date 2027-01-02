import FuseUtils from "@fuse/utils";
import FuseLoading from "@fuse/core/FuseLoading";
import { Navigate } from "react-router-dom";
import settingsConfig from "app/configs/settingsConfig";
import SignInConfig from "../main/sign-in/SignInConfig";
import SignUpConfig from "../main/sign-up/SignUpConfig";
import Error404Page from "../main/404/Error404Page";
import authRoleExamplesConfigs from "../main/auth/authRoleExamplesConfigs";

/***Authentication-based-config starts*/
import SignAcceptInviteConfig from "../main/sign-accept-invite/SignAcceptInviteConfig";
import forgotPasswordConfig from "../main/sign-forgot-password/forgotPasswordPagesConfig";
import resetPasswordConfig from "../main/sign-reset-password/resetPasswordPagesConfig";
import SignOutConfig from "../main/sign-out/SignOutConfig";
import WalkInPayConfig from "../main/walkin-pay/WalkInPayConfig";
/***##########################Authentication-based-config ends#########################*/

/***Bookings & Reservations-based-config  starts*/
import userReservationPagesConfig from "../main/zrootclient/buz-bookings/user-reservations/userReservationPagesConfig";
/***#######################################Bookings & Reservations-based-config  ends########################*/
import financePagesConfig from "../main/africanshops-finance/finance-v2/financePagesConfig";
import AfricanshopsMessengerAppConfig from "../main/africanshops-messenger/AfricanshopsMessengerAppConfig";

import blogAppConfig from "../main/newsblog/blogAppConfig";
import userMarketPlacePagesConfig from "../main/zrootclient/buz-marketplace/userMarketPlacePagesConfig";
import userDisputesPagesConfig from "../main/zrootclient/buz-disputes/userDisputesPagesConfig";
import bulkPagesConfig from "../main/zrootclient/buz-bulk/bulkPagesConfig";
import agroPagesConfig from "../main/zrootclient/buz-agro/agroPagesConfig";
import userFoodMartPagesConfig from "../main/zrootclient/buz-foodmart/userFoodMartPagesConfig";
import UserSettingsAppConfig from "../main/zrootclient/settings/UserSettingsAppConfig";
import userProfileAppConfig from "../main/zrootclient/profile/userProfileAppConfig";
import MarketplaceWithSidebarsContentScrollComponent from "../main/zrootclient/buz-marketplace/shops/marketplace/MarketplaceWithSidebarsContentScrollComponent";
import BookingsPageWithSidebarsContentScrollComponent from "../main/zrootclient/buz-bookings/bookingsPage/BookingsPageWithSidebarsContentScrollComponent";
import FoodMartWithSidebarsContentScrollPage from "../main/zrootclient/buz-foodmart/foodMartPage/FoodMartWithSidebarsContentScrollPage";
import VisitFoodMartWithContentScrollPage from "../main/zrootclient/buz-foodmart/visitFoodMartPage/VisitFoodMartWithContentScrollPage";
import HostPage from "../main/zrootclient/buz-bookings/hostPage/HostPage";
import BookingsSinglePageWithSidebarsContentScroll from "../main/zrootclient/buz-bookings/bookingsSinglePage/BookingsSinglePageWithSidebarsContentScroll";
import FoodMartSingleMenuWithContentScrollPage from "../main/zrootclient/buz-foodmart/foodMartSingleMenuPage/FoodMartSingleMenuWithContentScrollPage";
import SingleProductWithContentScrollPage from "../main/zrootclient/buz-marketplace/shops/singleProductPage/SingleProductWithContentScrollPage";
import MarketplaceProductsByCatWithContentScrollPage from "../main/zrootclient/buz-marketplace/shops/marketplaceProductsByCat/MarketplaceProductsByCatWithContentScrollPage";
import StorePage, { StoreRedirect } from "../main/zrootclient/buz-marketplace/shops/storePage/StorePage";
import DiscoverPage from "../main/zrootclient/buz-realestates/estates/DiscoverPage";
import HomesBrowse from "../main/zrootclient/buz-realestates/estates/browse/HomesBrowse";
import HomePage from "../main/zrootclient/buz-realestates/estates/home/HomePage";
import EstatesPage from "../main/zrootclient/buz-realestates/estates/EstatesPage";
import EstatePage from "../main/zrootclient/buz-realestates/estates/EstatePage";
import userRealEstatePagesConfig from "../main/zrootclient/buz-realestates/realEstatePagesConfig";
import ShopFinderPage from "../main/zrootclient/buz-engineering/shop-finder/ShopFinderPage";
import ShopDetailPage from "../main/zrootclient/buz-engineering/shop-finder/ShopDetailPage";
import MyMachinesPage from "../main/zrootclient/buz-engineering/my-machines/MyMachinesPage";
import MyBookingsPage from "../main/zrootclient/buz-engineering/bookings/MyBookingsPage";
import BookingDetailPage from "../main/zrootclient/buz-engineering/bookings/BookingDetailPage";
import ModernLandingPage from "../main/vendors-shop/home/home/ModernLandingPage";
import SearchResultsPage from "../main/vendors-shop/home/search/SearchResultsPage";
import MarketPage from "../main/zrootclient/buz-marketplace/shops/marketPage/MarketPage";
import AboutUs from "../main/vendors-shop/home/home/AboutUs";
import ContactUs from "../main/vendors-shop/home/home/ContactUs";
import CareersListPage from "../main/vendors-shop/careers/CareersListPage";
import CareerPositionPage from "../main/vendors-shop/careers/CareerPositionPage";
import LegalDocumentPage from "../main/vendors-shop/legal/LegalDocumentPage";
import { DELETE_ACCOUNT_DOCUMENT } from "../main/vendors-shop/legal/deleteAccountContent";
import { LEGAL_DOCUMENT_KEYS } from "../constants/legalDocumentKeys";
import MyApplicationsPage from "../main/vendors-shop/careers/MyApplicationsPage";
import MarketplaceDealsWithSidebarsContentScrollComponent from "../main/zrootclient/buz-marketplace/shops/marketplace/MarketplaceDealsWithSidebarsContentScrollComponent";

/***Shared KYC (platform-wide, not civic-only) */
import KycManagePage from "../main/zrootclient/civic-shared/kyc/KycManagePage";
import KycFaceCaptureBridgePage from "../main/zrootclient/civic-shared/kyc/bridge/KycFaceCaptureBridgePage";
import KycWebAuthnBridgePage from "../main/zrootclient/civic-shared/kyc/bridge/KycWebAuthnBridgePage";

const routeConfigs = [
  /***
   * ##########################################################################
   * Authentication concern routes starts here
   * ############################################################################
   * */
  SignInConfig,
  SignUpConfig,
  SignAcceptInviteConfig,
  forgotPasswordConfig,
  resetPasswordConfig,
  SignOutConfig,
  WalkInPayConfig,
  /***
   * ##########################################################################
   * Authentication concern routes ends here
   * ############################################################################
   * */

  /****
   * #########################################################################################
   * Africanshops Dashboard Configs Starts Here
   * #########################################################################################
   * */
  financePagesConfig,
  AfricanshopsMessengerAppConfig,

  UserSettingsAppConfig,
  userProfileAppConfig,

  /****
   * ############################################################################################
   * Africanshops Dashboard Configs Ends Here
   * ############################################################################################
   * */

  /****
   * #########################################################################################
   * Africanshops BOOKINGS-ROUTES Configs starts Here
   * #########################################################################################
   * */
  userReservationPagesConfig,
  /****
   * #########################################################################################
   * Africanshops BOOKINGS-ROUTES Configs ends Here
   * #########################################################################################
   * */

  /****
   * #########################################################################################
   * Africanshops MARKET-PLACE_ROUTES Configs starts Here
   * #########################################################################################
   * */
  userMarketPlacePagesConfig,
  /****
   * #########################################################################################
   * Africanshops MARKET-PLACE-ROUTES Configs ends Here
   * #########################################################################################
   * */

  /****
   * #########################################################################################
   * Africanshops DISPUTES Configs starts Here
   * #########################################################################################
   * */
  userDisputesPagesConfig,
  bulkPagesConfig,
  agroPagesConfig,
  /****
   * #########################################################################################
   * Africanshops DISPUTES Configs ends Here
   * #########################################################################################
   * */

  /****
   * #########################################################################################
   * Africanshops RESTAURANTS_CLUBS_&_SPOTS_ROUTES Configs starts Here
   * #########################################################################################
   * */
  userFoodMartPagesConfig,
  /****
   * #########################################################################################
   * Africanshops RESTAURANTS_CLUBS_&_SPOTS_ROUTES Configs ends Here
   * #########################################################################################
   * */

  /****
   * #########################################################################################
   * Africanshops REAL_ESTATE_ROUTES Configs starts Here
   * #########################################################################################
   * */
  userRealEstatePagesConfig,
  /****
   * #########################################################################################
   * Africanshops REAL_ESTATE_ROUTES Configs ENDS Here
   * #########################################################################################
   * */

  /****
   *#################################################################################################
   * Start of Un-Authenticated pages are listed below here
   * #######################################################################
   */
  blogAppConfig,
  /****
   *################################################################################################
   * End of Un-Authenticated pages are listed below here
   * ###############################################################################################
   */

  ...authRoleExamplesConfigs,
];
/**
 * The routes of the application.
 */
const routes = [
  ...FuseUtils.generateRoutesFromConfigs(routeConfigs, settingsConfig.defaultAuth),

  {
    path: "/account/kyc",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <KycManagePage />,
  },

  // Mobile-WebView bridge pages (2026-09-27, customer-7) — never opened
  // directly by a person; loaded inside react-native-webview by
  // customer-mobile so face-api.js/WebAuthn can run in a real browser
  // context. Fully bare (no app chrome) and deliberately NOT wrapped in
  // this app's own auth guard — the WebView has no access to customer-web's
  // own login session and authenticates purely via a token the mobile host
  // injects directly into the page (see KycFaceCaptureBridgePage.jsx for
  // the bridge contract; ported byte-for-byte from civic-web's identical
  // pages, which civic-mobile already uses the same way).
  {
    path: "/kyc-bridge/face-capture",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: false },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <KycFaceCaptureBridgePage />,
  },
  {
    path: "/kyc-bridge/webauthn-register",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: false },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <KycWebAuthnBridgePage />,
  },

  {
    path: "/",
    element: <ModernLandingPage />,
  },
  {
    path: "/about",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <AboutUs />,
  },
  {
    path: "/contact",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <ContactUs />,
  },
  {
    path: "/careers",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <CareersListPage />,
  },
  {
    path: "/careers/my-applications",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <MyApplicationsPage />,
  },
  {
    path: "/careers/:id",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <CareerPositionPage />,
  },
  {
    path: "/privacy",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <LegalDocumentPage documentKey={LEGAL_DOCUMENT_KEYS.PRIVACY_POLICY} eyebrow="Privacy" />,
  },
  {
    path: "/terms",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <LegalDocumentPage documentKey={LEGAL_DOCUMENT_KEYS.TERMS_AND_CONDITIONS} eyebrow="Legal" />,
  },
  {
    path: "/delete-account",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <LegalDocumentPage staticDocument={DELETE_ACCOUNT_DOCUMENT} eyebrow="Your data" />,
  },

  {
    path: "loading",
    element: <FuseLoading />,
  },
  {
    path: "404",
    element: <Error404Page />,
  },
  {
    path: "*",
    element: <Navigate to="404" />,
  },

  /****
   * ##############################################################
   * BOOKINGS activities starts
   * ##############################################################
   */
  {
    path: "/bookings/listings",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <BookingsPageWithSidebarsContentScrollComponent />,
  },
  {
    path: "/bookings/hosts/:shopId/view",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <HostPage />,
  },
  {
    path: "/bookings/listings/:bookingId/view",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <BookingsSinglePageWithSidebarsContentScroll />,
  },
  /****
   * ##############################################################
   * BOOKINGS activities ends
   * ##############################################################
   */

  /****
   * ##############################################################
   * REAL-ESTATE activities starts
   * ##############################################################
   */
  {
    path: "/realestate",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <DiscoverPage />,
  },
  {
    path: "/realestate/listings",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <HomesBrowse />,
  },
  {
    path: "/realestate/listings/:slug/view",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <HomePage />,
  },
  // launch-75: estates are public, like the listings; the server only ever sends approved estates and whitelisted fields
  {
    path: "/realestate/estates",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <EstatesPage />,
  },
  {
    path: "/realestate/estates/:slug",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <EstatePage />,
  },
  /****
   * ##############################################################
   * REAL-ESTATE activities ends
   * ##############################################################
   */

  /****
   * ##############################################################
   * ENGINEERING SERVICES activities starts (Phase E6b, 2026-09-23)
   * ##############################################################
   */
  {
    path: "/engineering/find-shops",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <ShopFinderPage />,
  },
  {
    path: "/engineering/shops/:id",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <ShopDetailPage />,
  },
  // Added Phase E6c (2026-09-24) — "My Machines" hub, reached from the
  // account menu or from a shop-detail booking's inline register shortcut.
  {
    path: "/engineering/my-machines",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <MyMachinesPage />,
  },
  // Added Phase E6d (2026-09-24) — "My Bookings" list + detail, reached
  // from the account menu.
  {
    path: "/engineering/my-bookings",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <MyBookingsPage />,
  },
  {
    path: "/engineering/my-bookings/:id",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: true },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <BookingDetailPage />,
  },
  /****
   * ##############################################################
   * ENGINEERING SERVICES activities ends
   * ##############################################################
   */

  /****
   * ##############################################################
   * Marketplace activities starts
   * ##############################################################
   */
  {
    path: "/search",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <SearchResultsPage />,
  },
  {
    path: "/marketplace/market/:marketId",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <MarketPage />,
  },
  {
    path: "/marketplace/shop",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <MarketplaceWithSidebarsContentScrollComponent />,
  },
  {
    path: "/marketplace/product/:productSlug/view",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <SingleProductWithContentScrollPage />,
  },
  {
    path: "/marketplace/products/:id/by-category",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <MarketplaceProductsByCatWithContentScrollPage />,
  },
  {
    path: "/deals",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <MarketplaceDealsWithSidebarsContentScrollComponent />,
  },
  {
    path: "/marketplace/merchant/:shopId/portal",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <StoreRedirect />,
  },
  {
    path: "/marketplace/store/:shopId/view",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <StorePage />,
  },
  /****
   * ##############################################################
   * Marketplace activities ends
   * ##############################################################
   */

  /****
   * ##############################################################
   * FOOD_MARTS activities starts
   * ##############################################################
   */
  {
    path: "/foodmarts/listings",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <FoodMartWithSidebarsContentScrollPage />,
  },
  {
    path: "/foodmarts/:martId/visit-mart/:id",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <VisitFoodMartWithContentScrollPage />,
  },
  {
    path: "/foodmarts/:rcsId/menu/:menuSlug/view",
    settings: {
      layout: {
        config: {
          navbar: { display: false },
          toolbar: { display: true },
          footer: { display: false },
          leftSidePanel: { display: false },
          rightSidePanel: { display: false },
        },
      },
    },
    element: <FoodMartSingleMenuWithContentScrollPage />,
  },
  /****
   * ##############################################################
   * FOOD_MARTS activities ends
   * ##############################################################
   */
];
export default routes;
