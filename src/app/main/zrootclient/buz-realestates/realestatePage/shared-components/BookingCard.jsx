import { distanceLabel } from "src/app/main/zrootclient/shared-near/nearby";
import { memo, useState } from "react";
import { Typography, IconButton, Button, Chip } from "@mui/material";
import { FavoriteBorder, Favorite, NavigateBefore, NavigateNext } from "@mui/icons-material";
import NavLinkAdapter from "@fuse/core/NavLinkAdapter";
import { formatCurrency } from "src/app/main/vendors-shop/PosUtils";

function priceSuffix(propertyUseCase, leaseTerm) {
  if (propertyUseCase !== "RENT") return "";
  if (leaseTerm === "MONTH") return "/mo";
  if (leaseTerm === "WEEK") return "/wk";
  return "/yr";
}

// Joins whichever of LGA/state/country the gateway resolved — a failed
// per-field lookup is dropped silently, never shown as blank/undefined.
function locationLabel(lga, state, country) {
  const parts = [lga, state, country].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

/**
 * BookingCard Component
 * Displays a property listing with an image slider — real fields only
 * (propertyUseCase/leaseTerm/rating/numReviews all come straight off the
 * estatelistproperties model, no bookings-specific placeholders like
 * "duration"/"host" that don't exist on this schema).
 */
function BookingCardBase({
  id,
  slug,
  images = [],
  title,
  price,
  roomCount,
  sittingroomCount,
  rating = 0,
  reviewCount = 0,
  propertyUseCase,
  leaseTerm,
  propertyCountryName,
  propertyStateName,
  propertyLgaName,
  distanceKm,
  priceMode,
  sqmArea,
  propertyType,
  createdAt,
  onHover,
}) {
  const isNew = createdAt && Date.now() - new Date(createdAt).getTime() < 7 * 24 * 3600 * 1000;
  const location = locationLabel(propertyLgaName, propertyStateName, propertyCountryName);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  const handlePrevImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const toggleFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFavorite(!isFavorite);
  };

  // Star rating component
  const renderStars = () => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <span key={`full-${i}`} className="text-black">
          ★
        </span>,
      );
    }

    if (hasHalfStar) {
      stars.push(
        <span key="half" className="text-black">
          ⯨
        </span>,
      );
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(
        <span key={`empty-${i}`} className="text-gray-300">
          ★
        </span>,
      );
    }

    return stars;
  };

  return (
    <div
      className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-2xl hover:-translate-y-2 transition duration-300"
      onMouseEnter={() => onHover?.(id)}
      onMouseLeave={() => onHover?.(null)}
    >
      {/* Image Slider Section */}
      <div className="relative group">
        <div className="relative h-160 overflow-hidden">
          {images.length > 0 ? (
            <img
              src={images[currentImageIndex]?.url || images[currentImageIndex]}
              alt={`${title} - Image ${currentImageIndex + 1}`}
              className="w-full h-full transition ease-in-out delay-150 hover:scale-105 object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-200 flex items-center justify-center px-4 py-2">
              <Typography color="text.secondary">No image available</Typography>
            </div>
          )}

          {/* Tags */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-6">
            <Chip
              label={propertyUseCase === "SALE" ? "For sale" : "For rent"}
              size="small"
              sx={{ backgroundColor: propertyUseCase === "SALE" ? "#2563eb" : "#ea580c", color: "white", fontWeight: 700 }}
            />
            {isNew && <Chip label="New" size="small" sx={{ backgroundColor: "#16a34a", color: "white", fontWeight: 700 }} />}
            <Chip
              label={priceMode === "FIXED" ? "Fixed price" : "Price negotiable"}
              size="small"
              data-testid="price-mode-tag"
              sx={{ backgroundColor: "rgba(255,255,255,.92)", color: priceMode === "FIXED" ? "#166534" : "#374151", fontWeight: 700 }}
            />
          </div>

          {/* Price on the photo */}
          <div
            className="absolute left-0 right-0 bottom-0 px-12 pt-24 pb-8"
            style={{ background: "linear-gradient(0deg, rgba(0,0,0,.7), rgba(0,0,0,0))" }}
          >
            <span className="text-white font-extrabold text-20">₦{formatCurrency(price)}</span>
            <span className="text-white/90 text-13 ml-4">{priceSuffix(propertyUseCase, leaseTerm)}</span>
          </div>

          {/* Favorite Button */}
          <IconButton
            onClick={toggleFavorite}
            className="absolute top-3 right-3 bg-white/80 hover:bg-white"
            size="small"
          >
            {isFavorite ? (
              <Favorite className="text-red-500" />
            ) : (
              <FavoriteBorder className="text-gray-700" />
            )}
          </IconButton>

          {/* Image Navigation Arrows */}
          {images.length > 1 && (
            <>
              <IconButton
                onClick={handlePrevImage}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
                size="small"
              >
                <NavigateBefore />
              </IconButton>

              <IconButton
                onClick={handleNextImage}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
                size="small"
              >
                <NavigateNext />
              </IconButton>

              {/* Image Dots Indicator */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2.5">
                {images.map((_, index) => (
                  <button
                    key={index}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setCurrentImageIndex(index);
                    }}
                    className={`w-6 h-6 rounded-full transition-all ${
                      index === currentImageIndex ? "bg-white w-6" : "bg-white/60 hover:bg-white/80"
                    }`}
                    aria-label={`Go to image ${index + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Content Section */}
      <div className="p-10">
        {/* Title */}
        <Typography
          variant="h6"
          className="font-semibold text-[14px] text-gray-900 mb-1 line-clamp-2 min-h-[3.5rem]"
        >
          {title}
        </Typography>

        {location && (
          <Typography variant="body2" className="text-gray-500 mb-2 text-[12px]">
            📍 {location}
          </Typography>
        )}
        {distanceLabel(distanceKm) && (
          <span
            className="inline-block mb-2 px-3 py-1 rounded-full text-xs font-semibold"
            style={{ background: "#eff6ff", color: "#1d4ed8" }}
            data-testid="property-distance"
          >
            {distanceLabel(distanceKm)}
          </span>
        )}

        {/* Stats */}
        <div className="flex flex-wrap items-center gap-x-16 gap-y-4 text-13 text-gray-700 mb-8">
          {roomCount ? <span>🛏 {roomCount} {roomCount === 1 ? "bedroom" : "bedrooms"}</span> : null}
          {sittingroomCount ? <span>🛋 {sittingroomCount} sitting {sittingroomCount === 1 ? "room" : "rooms"}</span> : null}
          {sqmArea ? <span>📏 {sqmArea} m²</span> : null}
          {propertyType === "LAND" ? <span>🌱 Land</span> : null}
          {reviewCount > 0 && (
            <span className="flex items-center gap-4">
              <span className="flex text-xs">{renderStars()}</span>({reviewCount})
            </span>
          )}
        </div>

        {/* View More Button */}
        <Button
          size="small"
          component={NavLinkAdapter}
          to={`/realestate/listings/${slug}/view`}
          fullWidth
          className="bg-orange-600 hover:bg-orange-800 text-white font-medium py-1.5 rounded-lg transition-colors duration-200"
        >
          {priceMode === "FIXED" && propertyUseCase === "SALE" ? "View and pay" : "View home"}
        </Button>
      </div>
    </div>
  );
}

const BookingCard = memo(BookingCardBase);
export default BookingCard;
