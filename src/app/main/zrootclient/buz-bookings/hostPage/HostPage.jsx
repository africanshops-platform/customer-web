import { styled } from "@mui/material/styles";
import FusePageSimpleWithMargin from "@fuse/core/FusePageSimple/FusePageSimpleWithMargin";
import { memo, useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import useThemeMediaQuery from "@fuse/hooks/useThemeMediaQuery";
import { Typography } from "@mui/material";
import { useShopSellerInfo } from "app/configs/data/server-calls/auth/userapp/a_merchants/useMerchantRepo";
import { useInfiniteBookingProperties } from "app/configs/data/server-calls/auth/userapp/a_bookings/useBookingPropertiesRepo";
import InfiniteList from "app/shared-components/infinite/InfiniteList";
import { PageSkeleton } from "src/app/shared-components/loading";
import "../../buz-marketplace/shops/storePage/store.css";
import StoreHero from "../../buz-marketplace/shops/storePage/StoreHero";
import StoreUpdatesPanel from "../../buz-marketplace/shops/storePage/StoreUpdatesPanel";
import DemoSidebar from "../../buz-marketplace/shops/singleProductPage/shared-components/DemoSidebar";
import DemoHeader from "../../buz-marketplace/shops/singleProductPage/shared-components/DemoHeader";
import BookingCard from "../bookingsPage/shared-components/BookingCard";
import { hostPagePath, hostStaysFilters, onlyHostStays } from "./hostStays";

const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
  "& .FusePageSimple-header": {
    backgroundColor: theme.palette.background.paper,
    borderBottomWidth: 1,
    borderStyle: "solid",
    borderColor: theme.palette.divider,
  },
}));

const PAGE_SIZE = 20;

/**
 * A host's page on Stays (drawing c-bk-v2-host), in the three-section frame: the host's details on the left, the centre is what the page is for
 * (who they are, then their stays), and the right is the host's real posts and 24 hour statuses. The feed is always shown.
 */
function ActiveHostPage() {
  const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down("lg"));
  const [leftOpen, setLeftOpen] = useState(!isMobile);
  const [rightOpen, setRightOpen] = useState(!isMobile);
  useEffect(() => {
    setLeftOpen(!isMobile);
    setRightOpen(!isMobile);
  }, [isMobile]);

  const { shopId } = useParams();
  const valid = Boolean(hostPagePath(shopId));
  const { merchant, market, isLoading: hostLoading } = useShopSellerInfo(valid ? shopId : undefined);
  const stays = useInfiniteBookingProperties(valid ? hostStaysFilters(shopId) : {}, PAGE_SIZE);

  const listings = useMemo(
    () => onlyHostStays(stays.data?.pages.flatMap((p) => p?.data?.bookingLists ?? []), shopId),
    [stays.data, shopId],
  );
  const total = stays.data?.pages?.[0]?.data?.pagination?.total;

  const shopData = useMemo(() => {
    if (!merchant) return null;
    return {
      id: merchant.id,
      shopName: merchant.shopname,
      address: merchant.address || market?.localityaddress,
      marketName: "Hotels and apartments",
      coordinates: null,
      phone: undefined, // the host's phone is never shown; guests message through the platform
      isVerified: Boolean(merchant.verified),
      memberSince: merchant.createdAt ? new Date(merchant.createdAt).getFullYear() : null,
    };
  }, [merchant, market]);

  const header = useMemo(
    () => (
      <DemoHeader
        leftSidebarToggle={() => setLeftOpen((o) => !o)}
        rightSidebarToggle={() => setRightOpen((o) => !o)}
      />
    ),
    [],
  );

  const content = (
    <div className="sp sp-center">
      {hostLoading && !shopData ? (
        <PageSkeleton />
      ) : (
        <>
          <StoreHero shopData={shopData} listingsTotal={stays.isLoading ? undefined : total} />
          <section className="sp-panel" style={{ padding: 16 }} data-testid="host-stays">
            <Typography sx={{ fontWeight: 900, fontSize: "1.25rem", mb: 1.5 }}>
              Stays{typeof total === "number" ? ` · ${total}` : ""}
            </Typography>
            {stays.isError && <Typography color="error">We could not load this host's stays.</Typography>}
            {!stays.isLoading && !stays.isError && listings.length === 0 && (
              <Typography sx={{ color: "#78716c" }}>This host has not published a stay yet.</Typography>
            )}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {listings.map((p) => (
                <BookingCard
                  key={p.id || p._id}
                  id={p.id || p._id}
                  slug={p.slug}
                  images={p.listingImages || []}
                  title={p.title}
                  address={p.propertyAddress ?? p.address}
                  price={p.price}
                  roomCount={p.roomCount}
                  rating={Number(p.rating) || 0}
                  reviewCount={Number(p.numReviews ?? p.reviewCount) || 0}
                  category={p.category}
                  bookingPeriod={p.bookingPeriod}
                />
              ))}
            </div>
            <InfiniteList
              hasNextPage={stays.hasNextPage}
              isFetchingNextPage={stays.isFetchingNextPage}
              fetchNextPage={stays.fetchNextPage}
              shown={listings.length}
              total={total}
              restoreKey={`host-${shopId}`}
            />
          </section>
        </>
      )}
    </div>
  );

  if (!valid) return <Navigate to="/bookings/listings" replace />;

  return (
    <Root
      header={header}
      content={content}
      leftSidebarOpen={leftOpen}
      leftSidebarOnClose={() => setLeftOpen(false)}
      leftSidebarContent={<DemoSidebar shopData={shopData} isLoading={hostLoading} />}
      rightSidebarOpen={rightOpen}
      rightSidebarOnClose={() => setRightOpen(false)}
      rightSidebarContent={<StoreUpdatesPanel shopId={shopId} shopName={shopData?.shopName} />}
      scroll="content"
    />
  );
}

export default memo(ActiveHostPage);
