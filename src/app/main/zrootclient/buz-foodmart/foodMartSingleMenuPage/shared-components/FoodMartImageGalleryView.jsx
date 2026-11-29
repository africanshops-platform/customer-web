import { useState } from "react";
import {
  Dialog,
  DialogContent,
  IconButton,
  Button,
  Typography,
  Rating,
  useMediaQuery,
  useTheme,
  Chip,
  Zoom,
} from "@mui/material";
import {
  Close,
  NavigateBefore,
  NavigateNext,
  ZoomIn,
  Favorite,
  FavoriteBorder,
  Share,
  LocalOffer,
  RestaurantMenu,
} from "@mui/icons-material";
import { motion, AnimatePresence } from "framer-motion";
import { formatCurrency } from "src/app/main/vendors-shop/PosUtils";

/**
 * FoodMartImageGalleryView — full-screen dish gallery modal.
 *
 * Modelled after ProductImageGalleryView (marketplace) and adapted with
 * RCS (Restaurant / Club / Spot) hub gestures:
 *   • Warm amber/orange tone throughout the right panel
 *   • "From the Kitchen" branding strip
 *   • "Add to Food Cart" CTA instead of generic "Add to Cart"
 *   • "Restaurant" badge on vendor replies
 *   • Dish-appropriate copy in review prompts
 */
function FoodMartImageGalleryView({ open, onClose, images = [], menuData = {}, onAddToCart }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const isTablet = useMediaQuery(theme.breakpoints.down("lg"));

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  const handlePrevImage = () =>
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));

  const handleNextImage = () =>
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));

  const hasDiscount = menuData?.listprice && menuData?.listprice > menuData?.price;
  const discountPercent = hasDiscount
    ? Math.round(((menuData.listprice - menuData.price) / menuData.listprice) * 100)
    : 0;

  if (!open || images.length === 0) return null;

  return (
    <Dialog
      open={open}
      onClose={() => {}}
      disableEscapeKeyDown
      maxWidth={false}
      fullScreen={isMobile}
      TransitionComponent={Zoom}
      transitionDuration={500}
      PaperProps={{
        sx: {
          width: isMobile ? "100vw" : isTablet ? "90vw" : "85vw",
          height: isMobile ? "100vh" : isTablet ? "85vh" : "90vh",
          maxWidth: isMobile ? "100vw" : isTablet ? "90vw" : "85vw",
          maxHeight: isMobile ? "100vh" : isTablet ? "85vh" : "90vh",
          margin: "auto",
          backgroundColor: "#0a0a0a",
          backgroundImage: "none",
          borderRadius: isMobile ? 0 : 3,
          overflow: "hidden",
        },
      }}
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: "rgba(0,0,0,0.85)",
            backdropFilter: "blur(8px)",
          },
        },
      }}
    >
      <DialogContent sx={{ padding: 0, position: "relative", overflow: "hidden", height: "100%" }}>

        {/* ── Animated close button ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, type: "spring" }}
          style={{ position: "absolute", top: 16, right: 16, zIndex: 1300 }}
        >
          <IconButton
            onClick={onClose}
            sx={{
              backgroundColor: "rgba(234,88,12,0.95)",
              color: "white",
              "&:hover": { backgroundColor: "#dc2626", transform: "rotate(90deg)" },
              transition: "all 0.3s ease",
              boxShadow: "0 4px 20px rgba(234,88,12,0.5)",
            }}
          >
            <Close />
          </IconButton>
        </motion.div>

        <div className={`flex ${isMobile ? "flex-col" : ""} h-full`}>

          {/* ── LEFT: Image viewer ── */}
          <div
            className={`${isMobile ? "w-full" : "w-1/2"} flex flex-col relative`}
            style={{ background: "linear-gradient(180deg, #0a0a0a 0%, #1a1a1a 100%)" }}
          >
            {/* "From the Kitchen" RCS branding strip */}
            <div
              className="flex items-center gap-2 px-4 py-2 flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #92400e 0%, #b45309 100%)" }}
            >
              <RestaurantMenu sx={{ color: "white", fontSize: "1rem" }} />
              <Typography sx={{ color: "white", fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.1em" }}>
                FROM THE KITCHEN
              </Typography>
            </div>

            {/* Main image */}
            <div
              className={`${isMobile ? "h-[40vh]" : "flex-1"} relative flex items-center justify-center ${isMobile ? "p-2" : "p-6"}`}
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentImageIndex}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: isZoomed ? 1.5 : 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                  src={images[currentImageIndex]?.url || images[currentImageIndex]}
                  alt={`Dish image ${currentImageIndex + 1}`}
                  className={`${isMobile ? "max-h-full" : "h-full"} w-full object-contain rounded-2xl cursor-pointer`}
                  onClick={() => setIsZoomed((z) => !z)}
                  style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}
                />
              </AnimatePresence>

              {/* Zoom hint */}
              {!isZoomed && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1 }}
                  className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
                >
                  <Chip
                    icon={<ZoomIn />}
                    label="Click image to zoom"
                    size="small"
                    sx={{
                      backgroundColor: "rgba(234,88,12,0.9)",
                      color: "white",
                      fontWeight: 600,
                      backdropFilter: "blur(10px)",
                      "& .MuiChip-icon": { color: "white" },
                    }}
                  />
                </motion.div>
              )}

              {/* Animated nav arrows */}
              {images.length > 1 && (
                <>
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    style={{ position: "absolute", left: isMobile ? 8 : 16, top: "50%", transform: "translateY(-50%)" }}
                  >
                    <IconButton
                      onClick={handlePrevImage}
                      sx={{
                        backgroundColor: "rgba(234,88,12,0.95)",
                        color: "white",
                        width: isMobile ? 40 : 56,
                        height: isMobile ? 40 : 56,
                        "&:hover": { backgroundColor: "#dc2626" },
                        boxShadow: "0 4px 20px rgba(234,88,12,0.4)",
                      }}
                    >
                      <NavigateBefore fontSize={isMobile ? "medium" : "large"} />
                    </IconButton>
                  </motion.div>
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    style={{ position: "absolute", right: isMobile ? 8 : 16, top: "50%", transform: "translateY(-50%)" }}
                  >
                    <IconButton
                      onClick={handleNextImage}
                      sx={{
                        backgroundColor: "rgba(234,88,12,0.95)",
                        color: "white",
                        width: isMobile ? 40 : 56,
                        height: isMobile ? 40 : 56,
                        "&:hover": { backgroundColor: "#dc2626" },
                        boxShadow: "0 4px 20px rgba(234,88,12,0.4)",
                      }}
                    >
                      <NavigateNext fontSize={isMobile ? "medium" : "large"} />
                    </IconButton>
                  </motion.div>
                </>
              )}

              {/* Counter chip */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="absolute top-4 left-4"
              >
                <Chip
                  label={`${currentImageIndex + 1} / ${images.length}`}
                  sx={{ backgroundColor: "rgba(0,0,0,0.8)", color: "white", fontWeight: 700, backdropFilter: "blur(10px)" }}
                />
              </motion.div>

              {/* Favourite + Share */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="absolute top-4 right-16 flex gap-2"
              >
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                  <IconButton
                    onClick={() => setIsFavorite((v) => !v)}
                    sx={{
                      backgroundColor: "rgba(0,0,0,0.8)",
                      color: isFavorite ? "#ef4444" : "white",
                      backdropFilter: "blur(10px)",
                      "&:hover": { backgroundColor: "rgba(234,88,12,0.9)" },
                    }}
                  >
                    {isFavorite ? <Favorite /> : <FavoriteBorder />}
                  </IconButton>
                </motion.div>
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                  <IconButton
                    sx={{
                      backgroundColor: "rgba(0,0,0,0.8)",
                      color: "white",
                      backdropFilter: "blur(10px)",
                      "&:hover": { backgroundColor: "rgba(234,88,12,0.9)" },
                    }}
                  >
                    <Share />
                  </IconButton>
                </motion.div>
              </motion.div>
            </div>

            {/* Thumbnail strip */}
            <div
              className={`${isMobile ? "p-3" : "p-4"} overflow-x-auto flex-shrink-0`}
              style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.85) 100%)", backdropFilter: "blur(10px)" }}
            >
              <div className={`flex ${isMobile ? "gap-2" : "gap-3"} ${isMobile ? "" : "justify-center"}`}>
                {images.map((image, index) => (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.1, y: -5 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`flex-shrink-0 rounded-xl overflow-hidden transition-all ${
                      index === currentImageIndex
                        ? "ring-4 ring-orange-500 shadow-lg"
                        : "ring-2 ring-gray-600 opacity-60 hover:opacity-100 hover:ring-orange-300"
                    }`}
                  >
                    <img
                      src={image?.url || image}
                      alt={`Thumbnail ${index + 1}`}
                      className={`${isMobile ? "w-20 h-16" : "w-28 h-20"} object-cover`}
                    />
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          {/* ── RIGHT: Dish details ── */}
          <div
            className={`${isMobile ? "w-full" : "w-1/2"} bg-white flex flex-col ${isMobile ? "h-[60vh]" : ""}`}
            style={{ background: "linear-gradient(180deg, #ffffff 0%, #fafaf9 100%)" }}
          >
            {/* Dish header */}
            <motion.div
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className={`${isMobile ? "p-4" : "p-6"} border-b-2 border-gray-200 flex-shrink-0`}
              style={{ background: "linear-gradient(135deg, #ffffff 0%, #fff7ed 100%)" }}
            >
              {/* Discount badge */}
              {hasDiscount && (
                <Chip
                  icon={<LocalOffer />}
                  label={`${discountPercent}% OFF`}
                  size="small"
                  sx={{
                    backgroundColor: "#ef4444",
                    color: "white",
                    fontWeight: 800,
                    mb: 1.5,
                    "& .MuiChip-icon": { color: "white" },
                  }}
                />
              )}

              <Typography variant={isMobile ? "h6" : "h5"} className="font-bold text-gray-900 mb-2">
                {menuData?.title || "Dish Name"}
              </Typography>

              {menuData?.description && (
                <Typography variant={isMobile ? "body2" : "body1"} className="text-gray-600 mb-3 leading-relaxed">
                  {menuData.description}
                </Typography>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-3 mb-3">
                <Typography
                  variant={isMobile ? "h5" : "h4"}
                  sx={{
                    fontWeight: 900,
                    background: "linear-gradient(to right, #ea580c, #dc2626)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  ₦{formatCurrency(menuData?.price)}
                </Typography>
                {menuData?.listprice && (
                  <Typography variant={isMobile ? "body1" : "h6"} className="text-gray-400 line-through">
                    ₦{formatCurrency(menuData?.listprice)}
                  </Typography>
                )}
              </div>

              {/* Rating */}
              {menuData?.rating > 0 && menuData?.reviewCount > 0 && (
                <div className="flex items-center gap-2 mb-4">
                  <Rating
                    value={menuData.rating}
                    readOnly
                    size={isMobile ? "small" : "medium"}
                    sx={{ "& .MuiRating-iconFilled": { color: "#f59e0b" } }}
                  />
                  <Typography variant={isMobile ? "body2" : "body1"} className="text-gray-700 font-semibold">
                    {menuData.rating}
                  </Typography>
                  <Typography variant="body2" className="text-gray-500">
                    ({menuData.reviewCount} reviews)
                  </Typography>
                </div>
              )}

              {/* Add to Food Cart CTA */}
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<RestaurantMenu />}
                  onClick={onAddToCart}
                  sx={{
                    background: "linear-gradient(135deg, #ea580c 0%, #dc2626 100%)",
                    "&:hover": { background: "linear-gradient(135deg, #c2410c 0%, #b91c1c 100%)" },
                    textTransform: "none",
                    fontSize: isMobile ? "0.95rem" : "1.05rem",
                    fontWeight: 700,
                    py: 1.5,
                    borderRadius: "12px",
                    boxShadow: "0 4px 20px rgba(234,88,12,0.4)",
                  }}
                >
                  Add to Food Cart
                </Button>
              </motion.div>
            </motion.div>

            {/* ── Reviews panel (logged in) ── */}

            {/* ── Sign-in prompt (logged out) ── */}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default FoodMartImageGalleryView;
