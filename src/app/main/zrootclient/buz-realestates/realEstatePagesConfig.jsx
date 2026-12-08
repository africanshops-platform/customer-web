import { lazy } from "react";
const InspectionSchedulesPage = lazy(
  () => import("./estates/journey/MyViewings"),
);

const EstateOffersPage = lazy(() => import("./estates/journey/MyOffers"));
const PurchasesPage = lazy(() => import("./estates/journey/MyPurchases"));
const SavedHomesPage = lazy(() => import("./estates/journey/SavedHomes"));
const MessagesPage = lazy(() => import("./estates/journey/Messages"));
const PlanPaymentPage = lazy(() => import("./estates/journey/PlanPayment"));

const PropertyAcquisitionPage = lazy(
  () => import("./estates/purchase/PurchaseRoom"),
);

/**
 * The reset password pages config.
 */
const userRealEstatePagesConfig = {
  settings: {
    layout: {
      config: {
        navbar: {
          display: false,
        },
        toolbar: {
          display: true,
        },
        footer: {
          display: false,
        },
        leftSidePanel: {
          display: false,
        },
        rightSidePanel: {
          display: false,
        },
      },
    },
  },

  routes: [
    {
      path: "realestate/my-inspection-schedules",
      element: <InspectionSchedulesPage />, // (Done => Msvs)
    },

    {
      path: "realestate/my-offers",
      element: <EstateOffersPage />, // (Done => Msvs)
    },

    {
      path: "realestate/my-purchases",
      element: <PurchasesPage />, // The buyer's purchases (journey nav "Purchases")
    },

    {
      path: "realestate/saved-homes",
      element: <SavedHomesPage />, // Saved homes and alerts (drawing screen 12)
    },

    {
      path: "realestate/messages",
      element: <MessagesPage />, // Every company conversation (drawing screen 14)
    },

    {
      path: "realestate/plan-a-payment",
      element: <PlanPaymentPage />, // Installment plans for a home (drawing screen 13)
    },

    {
      path: "realestate/property-acquisition/:offerId",
      element: <PropertyAcquisitionPage />, // The Purchase room (drawing screen 11)
    },
  ],
};

export default userRealEstatePagesConfig;
