import { useMemo } from "react";
import VenueHero from "./VenueHero";
import { themeFor } from "../venueThemes";
import MenuEmptyState from "./MenuEmptyState";
import { dishRating } from "../venueProfile";
import "../venue-themes.css";
import FulfillmentBadge from "../../components/FulfillmentBadge";
import FuseLoading from "@fuse/core/FuseLoading";
import { motion } from "framer-motion";
import { useState } from "react";
import { Button, Typography, IconButton, Chip, Rating } from "@mui/material";
import {
  Favorite,
  FavoriteBorder,
  Visibility,
  LocalOffer,
  Star,
  NavigateBefore,
  NavigateNext,
} from "@mui/icons-material";
import NavLinkAdapter from "@fuse/core/NavLinkAdapter";
import { formatCurrency } from "src/app/main/vendors-shop/PosUtils";
import ClienttErrorPage from "src/app/main/zrootclient/components/ClienttErrorPage";
import { useGetRCSMenuItems, useInfiniteRcsMenu } from "app/configs/data/server-calls/auth/userapp/a_foodmart/useFoodMartsRepo";
import usePersistentFilters from "src/app/hooks/usePersistentFilters";
import InfiniteList, { PAGE_SIZE } from "app/shared-components/infinite/InfiniteList";
import MenuFilterStrip, { MENU_FILTER_DEFAULTS, menuApiFiltersFrom } from "./MenuFilterStrip";

/**
 * MenuItemCard - Individual menu item card component
 */
function MenuItemCard({ item, index }) {
  const [isFavorite, setIsFavorite] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  // A dish shows stars only when real reviews back them; never a default rating or a made-up count.
  const { rating: realRating, count: reviewCount } = dishRating(item);

  const images = item?.imageSrcs || [];
  const hasImages = images.length > 0;
  const hasMultiple = images.length > 1;

  const handlePrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const hasDiscount = item?.listprice && item?.listprice > item?.price;
  const discountPercent = hasDiscount
    ? Math.round(((item.listprice - item.price) / item.listprice) * 100)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="menu-card group bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden cursor-pointer flex flex-col"
    >
      {/* Image Section */}
      <div className="relative h-100 overflow-hidden bg-gray-100">
        {hasImages ? (
          <img
            src={images[currentImageIndex]?.url}
            alt={`${item?.title} - image ${currentImageIndex + 1}`}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center"
            style={{ background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)" }}
          >
            <span style={{ fontSize: "3rem" }}>🍽️</span>
          </div>
        )}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Prev / Next arrows — only when multiple images */}
        {hasMultiple && (
          <>
            <IconButton
              onClick={handlePrev}
              size="small"
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity shadow"
            >
              <NavigateBefore fontSize="small" />
            </IconButton>
            <IconButton
              onClick={handleNext}
              size="small"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity shadow"
            >
              <NavigateNext fontSize="small" />
            </IconButton>

            {/* Dot indicators */}
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-1.5">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setCurrentImageIndex(i);
                  }}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${
                    i === currentImageIndex ? "bg-white w-3" : "bg-white/60"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Discount Badge */}
        {hasDiscount && (
          <Chip
            icon={<LocalOffer fontSize="small" />}
            label={`${discountPercent}% OFF`}
            size="small"
            className="absolute top-3 left-3 shadow-lg"
            sx={{ backgroundColor: "#dc2626", color: "white", fontWeight: "bold" }}
          />
        )}

        {/* Popular Badge */}
        {index % 3 === 0 && (
          <Chip
            icon={<Star fontSize="small" />}
            label="Popular"
            size="small"
            className="absolute top-3 right-3 shadow-lg"
            sx={{
              background: "linear-gradient(to right, #f59e0b, #f97316)",
              color: "white",
              fontWeight: 600,
            }}
          />
        )}

        {/* Favorite Button */}
        <IconButton
          onClick={(e) => {
            e.preventDefault();
            setIsFavorite(!isFavorite);
          }}
          className="absolute bottom-3 right-3 bg-white/90 hover:bg-white shadow-lg"
          size="small"
        >
          {isFavorite ? <Favorite sx={{ color: "#ef4444" }} /> : <FavoriteBorder />}
        </IconButton>

        {/* Quick View Button - Shows on hover */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 10 }}
          className="absolute bottom-3 left-3"
        >
          <IconButton
            component={NavLinkAdapter}
            to={`/foodmarts/${item?.foodMartVendor}/menu/${item?.slug}/view`}
            className="bg-orange-600 hover:bg-orange-700 text-white shadow-lg"
            size="small"
          >
            <Visibility />
          </IconButton>
        </motion.div>
      </div>

      {/* Content Section */}
      <div className="p-5 flex flex-col flex-grow">
        {/* Category Badge */}
        <Chip
          label={item?.category || "Main Course"}
          size="small"
          className="mb-2 bg-orange-100 text-orange-800 font-medium"
          sx={{
            backgroundColor: "#ffedd5",
            color: "#c2410c",
            fontWeight: 500,
          }}
        />

        {/* Title */}
        <Typography
          variant="subtitle1"
          className="font-bold text-gray-900 mb-2 line-clamp-2 min-h-[3rem] cursor-pointer hover:text-orange-600 transition-colors"
          component={NavLinkAdapter}
          to={`/foodmarts/${item?.foodMartVendor}/menu/${item?.slug}/view`}
        >
          {item?.title}
        </Typography>

        {/* Description */}
        {item?.description && (
          <Typography variant="body2" className="text-gray-600 mb-3 line-clamp-2">
            {item?.description || "Delicious and freshly prepared meal."}
          </Typography>
        )}

        {/* Rating */}
        <div className="flex items-center gap-2 mb-3" data-testid="dish-rating">
          {realRating ? (
            <>
              <Rating
                value={realRating}
                precision={0.5}
                size="small"
                readOnly
                sx={{
                  "& .MuiRating-iconFilled": {
                    color: "#f59e0b",
                  },
                }}
              />
              <Typography variant="caption" className="text-gray-500">
                ({reviewCount})
              </Typography>
            </>
          ) : (
            <Typography variant="caption" className="text-gray-400">
              No reviews yet
            </Typography>
          )}
        </div>

        {/* Price Section */}
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="flex items-baseline gap-2">
              <Typography
                variant="h5"
                className="font-bold text-orange-600"
                sx={{ color: "#ea580c" }}
              >
                ₦{formatCurrency(item?.price)}
              </Typography>
              {hasDiscount && (
                <Typography variant="body2" className="line-through text-gray-400">
                  ₦{formatCurrency(item?.listprice)}
                </Typography>
              )}
            </div>
            <Typography variant="caption" className="text-gray-500">
              per {item?.unitPerQuantity || "serving"}
            </Typography>
          </div>
        </div>
        <div className="mb-3">
          <FulfillmentBadge item={item} withDetail />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mt-auto pt-4">
          <Button
            fullWidth
            variant="contained"
            startIcon={<Visibility />}
            component={NavLinkAdapter}
            to={`/foodmarts/${item?.foodMartVendor}/menu/${item?.slug}/view`}
            className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-semibold py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all duration-300"
            sx={{
              background: "linear-gradient(to right, #ea580c, #dc2626)",
              "&:hover": {
                background: "linear-gradient(to right, #c2410c, #b91c1c)",
              },
            }}
          >
            View More
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Demo Content
 */
function DemoContent(props) {
  const { rcsId, rcsFoodMart } = props;
  const venue = themeFor(rcsFoodMart?.operationMode);

  // reg-183 / reg-184: dish filters live in the address bar; dishes load 20 at a time as the visitor scrolls.
  const { values: menuValues, setValues: setMenuValues, reset: clearMenuFilters, activeCount } = usePersistentFilters(MENU_FILTER_DEFAULTS);
  const menuQuery = useMemo(() => menuApiFiltersFrom(menuValues), [menuValues]);
  const { data: menuPages, isLoading: menuLoading, isError: menuError, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteRcsMenu(rcsId, menuQuery, PAGE_SIZE);
  // the whole menu, unfiltered, only to know which category chips to show
  const { data: wholeMenu } = useGetRCSMenuItems(rcsId);
  const categories = useMemo(() => [...new Set((wholeMenu?.data?.menus || []).map((m) => m.category).filter(Boolean))], [wholeMenu]);
  const dishes = useMemo(() => (menuPages?.pages || []).flatMap((pg) => pg?.data?.menus || []), [menuPages]);
  const totalDishes = menuPages?.pages?.[0]?.data?.pagination?.total;

  if (menuLoading) {
    return <FuseLoading />;
  }

  if (menuError) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.1 } }}
        className="flex flex-col flex-1 items-center justify-center h-full"
      >
        <ClienttErrorPage message={"Error occurred while retrieving menu items"} />
      </motion.div>
    );
  }

  if (dishes.length === 0 && activeCount === 0) {
    // The venue still gets its own look (hero, ground, font) before it has a menu.
    return (
      <div className={`${venue.className} flex-auto p-0 sm:p-0`} style={{ background: venue.ground, fontFamily: venue.font }}>
        <VenueHero foodMart={rcsFoodMart} />
        <MenuEmptyState operationMode={rcsFoodMart?.operationMode} venueName={rcsFoodMart?.title} />
      </div>
    );
  }

  return (
    <div className={`${venue.className} flex-auto p-0 sm:p-0`} style={{ background: venue.ground, fontFamily: venue.font }}>
      <VenueHero foodMart={rcsFoodMart} />
      {/* Header Section */}
      <div className="px-8 py-6 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <Typography variant="h4" className="font-bold text-gray-900">
              Our Menu
            </Typography>
            <Typography variant="body2" className="text-gray-600 mt-1">
              Discover our delicious selection of {totalDishes ?? dishes.length} items
            </Typography>
          </div>
          <Chip
            label={`${totalDishes ?? dishes.length} Items`}
            className="bg-orange-100 text-orange-800 font-semibold"
            sx={{
              backgroundColor: "#ffedd5",
              color: "#c2410c",
              fontWeight: 600,
            }}
          />
        </div>
      </div>

      <MenuFilterStrip values={menuValues} onChange={setMenuValues} onClear={clearMenuFilters} categories={categories} total={totalDishes} activeCount={activeCount} />

      {/* Menu Grid */}
      <div className="p-8">
        {dishes.length === 0 ? (
          <div className="text-center py-24 text-gray-600" data-testid="menu-no-match">
            No dishes match these filters.{" "}
            <button type="button" onClick={clearMenuFilters} className="font-bold" style={{ color: "#c2410c" }}>Clear filters</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {dishes.map((item, index) => (
              <MenuItemCard key={item?.id || index} item={item} index={index} />
            ))}
          </div>
        )}
        <InfiniteList
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          shown={dishes.length}
          total={totalDishes}
          restoreKey={`menu:${rcsId}:${JSON.stringify(menuQuery)}`}
        />
      </div>
    </div>
  );
}

export default DemoContent;
