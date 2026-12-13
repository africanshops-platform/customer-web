import DirectorySwitch from "../../shared-directory/DirectorySwitch";
import { styled } from "@mui/material/styles";
import { useEffect, useState, useCallback, useMemo, memo } from "react";
import useThemeMediaQuery from "@fuse/hooks/useThemeMediaQuery";
import DemoHeader from "./shared-components/DemoHeader";
import DemoContent from "./shared-components/DemoContent";
import DemoSidebar from "./shared-components/DemoSidebar";
import DemoSidebarRight from "./shared-components/DemoSidebarRight";
import FusePageSimpleWithMargin from "@fuse/core/FusePageSimple/FusePageSimpleWithMargin";
import { useInfiniteFoodMarts } from "app/configs/data/server-calls/auth/userapp/a_foodmart/useFoodMartsRepo";
import usePersistentFilters from "src/app/hooks/usePersistentFilters";
import { PAGE_SIZE } from "app/shared-components/infinite/InfiniteList";
import { FILTER_DEFAULTS, apiFiltersFrom } from "./foodFilters";
import useGetUserAppSetting from "app/configs/data/server-calls/auth/userapp/a_userapp_settings/useAppSettingDomain";
import ServiceStatusLandingPage from "../../aapp-settings-from-admin/ServiceStatusLandingPage";
import NearMeBar from "../../shared-near/NearMeBar";
import useNearMe from "../../shared-near/useNearMe";

const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
  "& .FusePageSimple-header": {
    backgroundColor: theme.palette.background.paper,
    borderBottomWidth: 1,
    borderStyle: "solid",
    borderColor: theme.palette.divider,
  },
  "& .FusePageSimple-toolbar": {},
  "& .FusePageSimple-content": {},
  "& .FusePageSimple-sidebarHeader": {},
  "& .FusePageSimple-sidebarContent": {},
}));

/**
 * Active Food Mart Page Component
 * This component renders when the restaurants/clubs/spots service is ACTIVE
 */
function ActiveFoodMartPage() {
  const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down("lg"));
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(!isMobile);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(!isMobile);

  // The filters live in the address bar (reload, Back and shared links keep them); the list is an infinite list, 20 per page.
  const filterState = usePersistentFilters(FILTER_DEFAULTS);
  const { values: filterValues, setValues: setFilterValues, reset: clearFilters, activeCount } = filterState;

  // ── Near me (tracker customer-22; shared with bookings + real estate) ────────────────────────────────────────────
  const nm = useNearMe();

  useEffect(() => {
    setLeftSidebarOpen(!isMobile);
    setRightSidebarOpen(!isMobile);
  }, [isMobile]);

  // Near-me adds lat/lng/radiusKm to the same query, so the other filters keep working.
  const query = useMemo(() => ({ ...apiFiltersFrom(filterValues), ...(nm.nearParams || {}) }), [filterValues, nm.nearParams]);
  const { data, isLoading, isFetching, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteFoodMarts(query, PAGE_SIZE);

  const handleRegionCenter = useCallback((center) => nm.applyRegion(center), [nm.applyRegion]);

  // Memoize sidebar toggle handlers to prevent re-renders
  const handleLeftSidebarToggle = useCallback(() => {
    setLeftSidebarOpen(!leftSidebarOpen);
  }, [leftSidebarOpen]);

  const handleRightSidebarToggle = useCallback(() => {
    setRightSidebarOpen(!rightSidebarOpen);
  }, [rightSidebarOpen]);

  const handleLeftSidebarClose = useCallback(() => {
    setLeftSidebarOpen(false);
  }, []);

  const handleRightSidebarClose = useCallback(() => {
    setRightSidebarOpen(false);
  }, []);

  // Memoize derived data to avoid recalculation on every render
  const foodMarts = useMemo(() => (data?.pages || []).flatMap((pg) => pg?.data?.foodmarts || []), [data]);

  // Near-me found nothing in the radius: widen it step by step rather than leave an empty list (5 > 10 > 25 > 50 km).
  const { near: nearNow, widenIfEmpty } = nm;
  useEffect(() => {
    if (nearNow && !isLoading && !isFetching && !isError && foodMarts.length === 0) widenIfEmpty();
  }, [nearNow, isLoading, isFetching, isError, foodMarts.length, widenIfEmpty]);

  const totalItems = data?.pages?.[0]?.data?.pagination?.total || 0;

  // Memoize header component
  const headerComponent = useMemo(
    () => (
      <DemoHeader
        leftSidebarToggle={handleLeftSidebarToggle}
        rightSidebarToggle={handleRightSidebarToggle}
      />
    ),
    [handleLeftSidebarToggle, handleRightSidebarToggle],
  );

  // Memoize content component
  const contentComponent = useMemo(
    () => (
      <div className="flex flex-col w-full">
        <div className="px-8 pt-6">
          <NearMeBar
            near={nm.near}
            radiusKm={nm.radiusKm}
            widenedFrom={nm.widenedFrom}
            status={nm.gps.status}
            total={totalItems}
            isLoading={isLoading}
            onUseMyLocation={nm.useMyLocation}
            onPickPlace={nm.pickPlace}
            onRadius={nm.changeRadius}
            onClear={nm.clear}
          />
        </div>
        <DirectorySwitch vertical="food" itemsLabel="Listings">
          <DemoContent
          foodMarts={foodMarts}
          isLoading={isLoading}
          isError={isError}
          totalItems={totalItems}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          restoreKey={`foodmarts:${JSON.stringify(query)}`}
        />
        </DirectorySwitch>
      </div>
    ),
    [
      nm.near,
      nm.radiusKm,
      nm.gps.status,
      nm.useMyLocation,
      nm.pickPlace,
      nm.changeRadius,
      nm.clear,
      foodMarts,
      isLoading,
      isError,
      totalItems,
      hasNextPage,
      isFetchingNextPage,
      fetchNextPage,
      query,
    ],
  );

  // Memoize left sidebar content
  const leftSidebarContentComponent = useMemo(
    () => <DemoSidebar values={filterValues} onChange={setFilterValues} onClear={clearFilters} onRegionCenter={handleRegionCenter} activeCount={activeCount} />,
    [filterValues, setFilterValues, clearFilters, handleRegionCenter, activeCount],
  );

  // Memoize right sidebar content
  const rightSidebarContentComponent = useMemo(
    () => <DemoSidebarRight listingsData={foodMarts} near={nm.near} radiusKm={nm.radiusKm} userPoint={nm.gps.position} />,
    [foodMarts, nm.near, nm.radiusKm, nm.gps.position],
  );

  return (
    <Root
      header={headerComponent}
      content={contentComponent}
      leftSidebarOpen={leftSidebarOpen}
      leftSidebarOnClose={handleLeftSidebarClose}
      leftSidebarContent={leftSidebarContentComponent}
      rightSidebarOpen={rightSidebarOpen}
      rightSidebarOnClose={handleRightSidebarClose}
      rightSidebarContent={rightSidebarContentComponent}
      scroll="content"
    />
  );
}

// Memoize ActiveFoodMartPage to prevent unnecessary re-renders when parent re-renders
const MemoizedActiveFoodMartPage = memo(ActiveFoodMartPage);

/**
 * Main Food Mart Page Component with Service Status Check
 * Wraps the active food mart page with service status landing pages
 */
function FoodMartWithSidebarsContentScrollPage() {
  // Fetch user app settings
  const {
    data: appSettings,
    isLoading: isLoadingSettings,
    isError: isErrorSettings,
  } = useGetUserAppSetting();

  // Extract the restaurants/clubs/spots service status - memoized to prevent unnecessary re-renders
  const restaurantsClubsSpotsServiceStatus = useMemo(
    () => appSettings?.data?.payload?.restaurantsClubsSpotsServiceStatus,
    [appSettings?.data?.payload?.restaurantsClubsSpotsServiceStatus],
  );

  // Log service status only when it changes (development only)
  useEffect(() => {
    if (
      process.env.NODE_ENV === "development" &&
      restaurantsClubsSpotsServiceStatus !== undefined
    ) {
      console.log("Restaurants/Clubs/Spots Service Status:", restaurantsClubsSpotsServiceStatus);
    }
  }, [restaurantsClubsSpotsServiceStatus]);

  return (
    <ServiceStatusLandingPage
      serviceStatus={restaurantsClubsSpotsServiceStatus}
      ActiveComponent={MemoizedActiveFoodMartPage}
      isLoading={isLoadingSettings}
      isError={isErrorSettings}
      serviceName="Restaurants/Clubs/Spots"
    />
  );
}

export default FoodMartWithSidebarsContentScrollPage;
