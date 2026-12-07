import { useState } from "react";
import {
  Dialog,
  DialogContent,
  IconButton,
  useMediaQuery,
  useTheme,
  Typography,
  Rating,
} from "@mui/material";
import { Close, NavigateBefore, NavigateNext } from "@mui/icons-material";

/**
 * ImageGalleryView Modal Component
 * Full-screen modal for viewing property images with the listing details
 */
function ImageGalleryView({ open, onClose, images = [], propertyData = {} }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const isTablet = useMediaQuery(theme.breakpoints.down("lg"));

  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleThumbnailClick = (index) => {
    setCurrentImageIndex(index);
  };

  if (!open || images.length === 0) return null;

  return (
    <Dialog
      open={open}
      onClose={() => {}} // Prevent closing on backdrop click
      disableEscapeKeyDown // Prevent closing on ESC key
      maxWidth={false}
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          width: isMobile ? "100vw" : isTablet ? "90vw" : "85vw",
          height: isMobile ? "100vh" : isTablet ? "85vh" : "90vh",
          maxWidth: isMobile ? "100vw" : isTablet ? "90vw" : "85vw",
          maxHeight: isMobile ? "100vh" : isTablet ? "85vh" : "90vh",
          margin: "auto",
          backgroundColor: "#0a0a0a",
          backgroundImage: "none",
          borderRadius: isMobile ? 0 : 2,
        },
      }}
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: "rgba(0, 0, 0, 0.4)", // More transparent backdrop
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
        <IconButton
          onClick={onClose}
          sx={{
            position: "absolute",
            top: 16,
            right: 16,
            zIndex: 1300,
            backgroundColor: "rgba(255, 255, 255, 0.9)",
            "&:hover": {
              backgroundColor: "rgba(255, 255, 255, 1)",
            },
          }}
        >
          <Close />
        </IconButton>

        <div className={`flex ${isMobile ? "flex-col" : ""} h-full`}>
          {/* Left Side - Image Viewer */}
          <div className={`${isMobile ? "w-full" : "w-1/2"} flex flex-col bg-black`}>
            {/* Main Image Display */}
            <div
              className={`${isMobile ? "h-[40vh]" : "flex-1"} relative flex items-center justify-center ${isMobile ? "p-2" : "p-4"}`}
            >
              <img
                src={images[currentImageIndex]?.url || images[currentImageIndex]}
                alt={`Property image ${currentImageIndex + 1}`}
                className={`${isMobile ? "max-h-full" : "h-full"} w-full object-contain rounded-lg`}
              />

              {/* Navigation Arrows */}
              {images.length > 1 && (
                <>
                  <IconButton
                    onClick={handlePrevImage}
                    sx={{
                      position: "absolute",
                      left: isMobile ? 8 : 16,
                      top: "50%",
                      transform: "translateY(-50%)",
                      backgroundColor: "rgba(255, 255, 255, 0.9)",
                      width: isMobile ? 36 : 40,
                      height: isMobile ? 36 : 40,
                      "&:hover": {
                        backgroundColor: "rgba(255, 255, 255, 1)",
                      },
                    }}
                  >
                    <NavigateBefore fontSize={isMobile ? "small" : "medium"} />
                  </IconButton>

                  <IconButton
                    onClick={handleNextImage}
                    sx={{
                      position: "absolute",
                      right: isMobile ? 8 : 16,
                      top: "50%",
                      transform: "translateY(-50%)",
                      backgroundColor: "rgba(255, 255, 255, 0.9)",
                      width: isMobile ? 36 : 40,
                      height: isMobile ? 36 : 40,
                      "&:hover": {
                        backgroundColor: "rgba(255, 255, 255, 1)",
                      },
                    }}
                  >
                    <NavigateNext fontSize={isMobile ? "small" : "medium"} />
                  </IconButton>
                </>
              )}

              {/* Image Counter */}
              <div
                className={`absolute ${isMobile ? "bottom-2" : "bottom-4"} left-1/2 transform -translate-x-1/2 bg-black bg-opacity-60 text-white ${isMobile ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm"} rounded-full`}
              >
                {currentImageIndex + 1} / {images.length}
              </div>
            </div>

            {/* Thumbnail Strip */}
            <div className={`bg-gray-900 ${isMobile ? "p-2" : "p-4"} overflow-x-auto`}>
              <div
                className={`flex ${isMobile ? "gap-1" : "gap-2"} justify-start ${isMobile ? "" : "justify-center"}`}
              >
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => handleThumbnailClick(index)}
                    className={`flex-shrink-0 transition-all ${
                      index === currentImageIndex
                        ? "ring-2 ring-orange-500 opacity-100"
                        : "opacity-50 hover:opacity-75"
                    }`}
                  >
                    <img
                      src={image?.url || image}
                      alt={`Thumbnail ${index + 1}`}
                      className={`${isMobile ? "w-16 h-12" : "w-24 h-16"} object-cover rounded`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Side - Property Details Panel */}

          <div
            className={`${isMobile ? "w-full" : "w-1/2"} bg-white flex flex-col ${isMobile ? "h-[60vh]" : ""}`}
          >
            {/* Property Header */}
            <div className={`${isMobile ? "p-3" : "p-6"} border-b`}>
              <div className="mb-2">
                <Typography variant={isMobile ? "subtitle1" : "h6"} className="font-bold text-gray-900">
                  {propertyData?.title || "Property Details"}
                </Typography>
              </div>
              <Typography variant={isMobile ? "caption" : "body2"} className="text-gray-600 mb-2">
                {propertyData?.shortDescription || ""}
              </Typography>
              {propertyData?.rating > 0 && propertyData?.reviewCount > 0 && (
                <div className="flex items-center gap-2">
                  <Rating value={propertyData.rating} readOnly size="small" />
                  <Typography variant={isMobile ? "caption" : "body2"} className="text-gray-600">
                    {propertyData.rating} ({propertyData.reviewCount} reviews)
                  </Typography>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ImageGalleryView;
