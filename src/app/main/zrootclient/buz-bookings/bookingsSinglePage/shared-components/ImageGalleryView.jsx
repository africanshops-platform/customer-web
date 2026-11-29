import { useState } from "react";
import {
  Dialog,
  DialogContent,
  IconButton,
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
  LocationOn,
} from "@mui/icons-material";
import { motion, AnimatePresence } from "framer-motion";

/**
 * ImageGalleryView Modal Component
 * Full-screen modal for viewing property images with the listing details
 */
function ImageGalleryView({ open, onClose, images = [], propertyData = {} }) {

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const isTablet = useMediaQuery(theme.breakpoints.down("lg"));

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  const handlePrevImage = () => {
    setIsZoomed(false);
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setIsZoomed(false);
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleThumbnailClick = (index) => {
    setIsZoomed(false);
    setCurrentImageIndex(index);
  };

  // Normalise image src — handles both {url: '...'} objects and plain strings
  const getImageSrc = (image) => image?.url || image;

  if (!open || images.length === 0) return null;

  return (
    <Dialog
      open={open}
      onClose={() => {}}
      disableEscapeKeyDown
      maxWidth={false}
      fullScreen={isMobile}
      TransitionComponent={Zoom}
      transitionDuration={400}
      PaperProps={{
        sx: {
          width: isMobile ? "100vw" : isTablet ? "80vw" : "70vw",
          height: isMobile ? "100vh" : isTablet ? "80vh" : "78vh",
          maxWidth: isMobile ? "100vw" : isTablet ? "80vw" : "70vw",
          maxHeight: isMobile ? "100vh" : isTablet ? "80vh" : "78vh",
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
            backgroundColor: "rgba(0, 0, 0, 0.85)",
            backdropFilter: "blur(8px)",
          },
        },
      }}
    >
      <DialogContent
        sx={{
          padding: 0,
          position: "relative",
          overflow: "hidden",
          height: "100%",
        }}
      >
        {/* Close Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, type: "spring" }}
          style={{ position: "absolute", top: 16, right: 16, zIndex: 1300 }}
        >
          <IconButton
            onClick={onClose}
            sx={{
              backgroundColor: "rgba(234, 88, 12, 0.95)",
              color: "white",
              "&:hover": {
                backgroundColor: "#dc2626",
                transform: "rotate(90deg)",
              },
              transition: "all 0.3s ease",
              boxShadow: "0 4px 20px rgba(234, 88, 12, 0.5)",
            }}
          >
            <Close />
          </IconButton>
        </motion.div>

        <div className={`flex ${isMobile ? "flex-col" : ""} h-full`}>
          {/* Left Side - Image Viewer */}
          <div
            className={`${isMobile ? "w-full" : "w-1/2"} flex flex-col relative`}
            style={{ background: "linear-gradient(180deg, #0a0a0a 0%, #1a1a1a 100%)" }}
          >
            {/* Main Image */}
            <div
              className={`${isMobile ? "h-[40vh]" : "flex-1"} relative flex items-center justify-center overflow-hidden`}
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentImageIndex}
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: isZoomed ? 1.4 : 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 0.35 }}
                  src={getImageSrc(images[currentImageIndex])}
                  alt={`Property image ${currentImageIndex + 1}`}
                  className="absolute inset-0 w-full h-full object-cover cursor-pointer"
                  onClick={() => setIsZoomed(!isZoomed)}
                />
              </AnimatePresence>

              {/* Zoom Hint */}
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
                      backgroundColor: "rgba(234, 88, 12, 0.9)",
                      color: "white",
                      fontWeight: 600,
                      backdropFilter: "blur(10px)",
                      "& .MuiChip-icon": { color: "white" },
                    }}
                  />
                </motion.div>
              )}

              {/* Navigation Arrows */}
              {images.length > 1 && (
                <>
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    style={{
                      position: "absolute",
                      left: isMobile ? 8 : 16,
                      top: "50%",
                      transform: "translateY(-50%)",
                    }}
                  >
                    <IconButton
                      onClick={handlePrevImage}
                      sx={{
                        backgroundColor: "rgba(234, 88, 12, 0.95)",
                        color: "white",
                        width: isMobile ? 40 : 56,
                        height: isMobile ? 40 : 56,
                        "&:hover": { backgroundColor: "#dc2626" },
                        boxShadow: "0 4px 20px rgba(234, 88, 12, 0.4)",
                      }}
                    >
                      <NavigateBefore fontSize={isMobile ? "medium" : "large"} />
                    </IconButton>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    style={{
                      position: "absolute",
                      right: isMobile ? 8 : 16,
                      top: "50%",
                      transform: "translateY(-50%)",
                    }}
                  >
                    <IconButton
                      onClick={handleNextImage}
                      sx={{
                        backgroundColor: "rgba(234, 88, 12, 0.95)",
                        color: "white",
                        width: isMobile ? 40 : 56,
                        height: isMobile ? 40 : 56,
                        "&:hover": { backgroundColor: "#dc2626" },
                        boxShadow: "0 4px 20px rgba(234, 88, 12, 0.4)",
                      }}
                    >
                      <NavigateNext fontSize={isMobile ? "medium" : "large"} />
                    </IconButton>
                  </motion.div>
                </>
              )}

              {/* Image Counter */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="absolute top-4 left-4"
              >
                <Chip
                  label={`${currentImageIndex + 1} / ${images.length}`}
                  sx={{
                    backgroundColor: "rgba(0, 0, 0, 0.8)",
                    color: "white",
                    fontWeight: 700,
                    fontSize: isMobile ? "0.875rem" : "1rem",
                    backdropFilter: "blur(10px)",
                  }}
                />
              </motion.div>

              {/* Quick Actions */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="absolute top-4 right-4 flex gap-2"
              >
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                  <IconButton
                    onClick={() => setIsFavorite(!isFavorite)}
                    sx={{
                      backgroundColor: "rgba(0, 0, 0, 0.8)",
                      color: isFavorite ? "#ef4444" : "white",
                      backdropFilter: "blur(10px)",
                      "&:hover": { backgroundColor: "rgba(234, 88, 12, 0.9)" },
                    }}
                  >
                    {isFavorite ? <Favorite /> : <FavoriteBorder />}
                  </IconButton>
                </motion.div>
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                  <IconButton
                    sx={{
                      backgroundColor: "rgba(0, 0, 0, 0.8)",
                      color: "white",
                      backdropFilter: "blur(10px)",
                      "&:hover": { backgroundColor: "rgba(234, 88, 12, 0.9)" },
                    }}
                  >
                    <Share />
                  </IconButton>
                </motion.div>
              </motion.div>
            </div>

            {/* Thumbnail Strip */}
            <div
              className={`${isMobile ? "p-3" : "p-4"} overflow-x-auto`}
              style={{
                background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.8) 100%)",
                backdropFilter: "blur(10px)",
              }}
            >
              <div
                className={`flex ${isMobile ? "gap-2" : "gap-3"} ${isMobile ? "justify-start" : "justify-center"}`}
              >
                {images.map((image, index) => (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.1, y: -5 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleThumbnailClick(index)}
                    className={`flex-shrink-0 rounded-xl overflow-hidden transition-all ${
                      index === currentImageIndex
                        ? "ring-4 ring-orange-500 shadow-lg"
                        : "ring-2 ring-gray-600 opacity-60 hover:opacity-100 hover:ring-orange-300"
                    }`}
                  >
                    <img
                      src={getImageSrc(image)}
                      alt={`Thumbnail ${index + 1}`}
                      className={`${isMobile ? "w-20 h-16" : "w-28 h-20"} object-cover`}
                    />
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Side - Property Details Panel */}
          <div
            className={`${isMobile ? "w-full" : "w-1/2"} bg-gradient-to-b from-white to-gray-50 flex flex-col ${isMobile ? "h-[60vh]" : ""}`}
          >
            {/* Property Header */}
            <motion.div
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className={`${isMobile ? "p-4" : "p-6"} bg-white border-b-2 border-gray-200`}
            >
              <Typography variant={isMobile ? "h6" : "h5"} className="font-bold text-gray-900 mb-2">
                {propertyData?.title || "Property Details"}
              </Typography>

              {propertyData?.address && (
                <div className="flex items-center gap-1 mb-2">
                  <LocationOn sx={{ fontSize: "1rem", color: "#ea580c" }} />
                  <Typography variant="body2" className="text-gray-600">
                    {propertyData.address}
                  </Typography>
                </div>
              )}

              <Typography variant={isMobile ? "body2" : "body1"} className="text-gray-600 mb-3">
                {propertyData?.shortDescription || ""}
              </Typography>

              {propertyData?.rating > 0 && propertyData?.reviewCount > 0 && (
                <div className="flex items-center gap-2">
                  <Rating
                    value={propertyData.rating}
                    readOnly
                    size={isMobile ? "small" : "medium"}
                    sx={{ "& .MuiRating-iconFilled": { color: "#f59e0b" } }}
                  />
                  <Typography variant="body2" className="text-gray-700 font-semibold">
                    {propertyData.rating}
                  </Typography>
                  <Typography variant="body2" className="text-gray-500">
                    ({propertyData.reviewCount} reviews)
                  </Typography>
                </div>
              )}
            </motion.div>

          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ImageGalleryView;
