import DirectorySwitch from "../../shared-directory/DirectorySwitch";
import { styled } from "@mui/material/styles";
import { useEffect, useState, useCallback, useMemo, memo } from "react";
import { useSearchParams } from "react-router-dom";
import FusePageSimpleWithMargin from "@fuse/core/FusePageSimple/FusePageSimpleWithMargin";
import useThemeMediaQuery from "@fuse/hooks/useThemeMediaQuery";
import { useInfiniteBookingProperties } from "app/configs/data/server-calls/auth/userapp/a_bookings/useBookingPropertiesRepo";
import { PAGE_SIZE } from "app/shared-components/infinite/InfiniteList";
import useGetUserAppSetting from "app/configs/data/server-calls/auth/userapp/a_userapp_settings/useAppSettingDomain";
import DemoHeader from "./shared-components/DemoHeader";
import DemoContent from "./shared-components/DemoContent";
import DemoSidebar from "./shared-components/DemoSidebar";
import DemoSidebarRight from "./shared-components/DemoSidebarRight";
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
 * The SimpleWithSidebarsContentScroll page - Active Component
 * This component renders when the bookings service is ACTIVE
 */
function ActiveBookingsPage() {
  const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down("lg"));
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(!isMobile);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(!isMobile);

  const [searchParams] = useSearchParams();

  // Filters only; the list is infinite (20 per page), so there is no page or offset to keep in the address.
  // A search typed on the home page arrives as ?q=
  const [filters, setFilters] = useState({
    ...(searchParams.get("q") ? { title: searchParams.get("q") } : {}),
  });

  // ── Near me (tracker customer-22; shared with real estate + food venues) ───────────────────────────────────────────
  const nm = useNearMe();

  useEffect(() => {
    setLeftSidebarOpen(!isMobile);
    setRightSidebarOpen(!isMobile);
  }, [isMobile]);

  // Fetch booking properties with filters
  // Near-me adds lat/lng/radiusKm to the very same query, so every other filter and the pagination keep working.
  const queryFilters = useMemo(() => (nm.nearParams ? { ...filters, ...nm.nearParams } : filters), [filters, nm.nearParams]);
  const { data: bookingprops, isLoading, isFetching, isError, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteBookingProperties(queryFilters, PAGE_SIZE);

  // Handle filter changes from FilterList component
  const handleFilterChange = useCallback(
    (newFilters) => {
      // Map FilterList filter names to API parameter names
      const apiFilters = {};

      // Keyword search (maps to title or slug)
      if (newFilters.keyword) {
        apiFilters.title = newFilters.keyword;
      }

      // Property type (category)
      if (newFilters.propertyType) {
        apiFilters.category = newFilters.propertyType;
      }

      // Location filters
      if (newFilters.country) {
        apiFilters.propertyCountry = newFilters.country;
      }
      if (newFilters.state) {
        apiFilters.propertyState = newFilters.state;
      }
      if (newFilters.lga) {
        apiFilters.propertyLga = newFilters.lga;
      }

      // Price range
      if (newFilters.priceRange && Array.isArray(newFilters.priceRange)) {
        apiFilters.minPrice = newFilters?.priceRange[0];
        apiFilters.maxPrice = newFilters?.priceRange[1];
      }

      // Room count 
      if (newFilters.roomCount) {
        apiFilters.roomCount = newFilters.roomCount;
      }

      // Bathroom count
      if (newFilters.bathroomCount) {
        apiFilters.bathroomCount = newFilters.bathroomCount;
      }

      // Amenities (join array into comma-separated string)
      if (newFilters.amenities && newFilters.amenities.length > 0) {
        apiFilters.checkedAmenities = newFilters.amenities.join(",");
      }

      // Choosing a Country / State / LGA / District while near-me is on recentres the search on that region's centre.
      nm.applyRegion(newFilters.regionCenter);

      // Update filters state (this will trigger useGetAllBookingProperties to refetch)
      setFilters(apiFilters);
    },
    [nm.applyRegion],
  );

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

  const bookingLists = useMemo(
    () => (bookingprops?.pages || []).flatMap((pg) => pg?.data?.bookingLists || []),
    [bookingprops],
  );
  const totalItems = bookingprops?.pages?.[0]?.data?.pagination?.total || 0;

  // Nothing within the radius: widen it step by step (5 > 10 > 25 > 50 km) and say so, rather than show an empty list.
  const { near: nearNow, widenIfEmpty } = nm;
  useEffect(() => {
    if (nearNow && !isLoading && !isFetching && !isError && bookingLists.length === 0) widenIfEmpty();
  }, [nearNow, isLoading, isFetching, isError, bookingLists.length, widenIfEmpty]);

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
        <DirectorySwitch vertical="bookings" itemsLabel="Listings">
          <DemoContent
          listings={bookingLists}
          isLoading={isLoading}
          isError={isError}
          totalItems={totalItems}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          restoreKey={`bookings:${JSON.stringify(queryFilters)}`}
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
      bookingLists,
      isLoading,
      isError,
      totalItems,
      hasNextPage,
      isFetchingNextPage,
      fetchNextPage,
      queryFilters,
      nm.widenedFrom,
    ],
  );

  // Memoize left sidebar content
  const leftSidebarContentComponent = useMemo(
    () => <DemoSidebar onFilterChange={handleFilterChange} />,
    [handleFilterChange],
  );

  // Memoize right sidebar content
  const rightSidebarContentComponent = useMemo(
    () => <DemoSidebarRight bookingsData={bookingLists} near={nm.near} radiusKm={nm.radiusKm} userPoint={nm.gps.position} />,
    [bookingLists, nm.near, nm.radiusKm, nm.gps.position],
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

// Memoize ActiveBookingsPage to prevent unnecessary re-renders when parent re-renders
const MemoizedActiveBookingsPage = memo(ActiveBookingsPage);

/**
 * Main Bookings Page Component with Service Status Check
 * Wraps the active bookings page with service status landing pages
 */
function BookingsPageWithSidebarsContentScrollComponent() {
  // Fetch user app settings
  const {
    data: appSettings,
    isLoading: isLoadingSettings,
    isError: isErrorSettings,
  } = useGetUserAppSetting();

  // Extract the bookings service status - memoized to prevent unnecessary re-renders
  const bookingsServiceStatus = useMemo(
    () => appSettings?.data?.payload?.bookingsServiceStatus,
    [appSettings?.data?.payload?.bookingsServiceStatus],
  );


  return (
    <ServiceStatusLandingPage
      serviceStatus={bookingsServiceStatus}
      ActiveComponent={MemoizedActiveBookingsPage}
      isLoading={isLoadingSettings}
      isError={isErrorSettings}
      serviceName="Bookings"
    />
  );
}

export default BookingsPageWithSidebarsContentScrollComponent;
