import { lazy } from "react";
// import EstateOffersPage from "./real-estate-offers/EstateOffersPage";
const InspectionSchedulesPage = lazy(
  () => import("./real-estate-inspection-schedules/InspectionSchedulesPage"),
);

const EstateOffersPage = lazy(() => import("./real-estate-offers/EstateOffersPage"));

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
      path: "realestate/property-acquisition/:offerId",
      element: <PropertyAcquisitionPage />, // The Purchase room (drawing screen 11)
    },
  ],
};

export default userRealEstatePagesConfig;
