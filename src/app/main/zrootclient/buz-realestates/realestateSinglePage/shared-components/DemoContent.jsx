import FuseLoading from "@fuse/core/FuseLoading";

import { motion } from "framer-motion";
import { useState } from "react";
import {
  Divider,
  IconButton,
  Rating,
  Typography,
} from "@mui/material";
import { formatCurrency } from "src/app/main/vendors-shop/PosUtils";
import ClienttErrorPage from "src/app/main/zrootclient/components/ClienttErrorPage";
import ImageGalleryView from "./ImageGalleryView";
import { Facebook, Twitter, Instagram, LinkedIn, CheckCircle } from "@mui/icons-material";

// Joins whichever of LGA/state/country the gateway resolved — a failed
// per-field lookup is dropped silently, never shown as blank/undefined.
function locationLabel(property) {
  const parts = [property?.propertyLgaName, property?.propertyStateName, property?.propertyCountryName].filter(
    Boolean,
  );
  return parts.length > 0 ? parts.join(", ") : null;
}

/**
 * Demo Content
 */
function DemoContent(props) {
  const { isLoading, isError, estatePropertyData } = props;
  const [galleryOpen, setGalleryOpen] = useState(false);

  console.log("Etate Property Data in DemoContent:", estatePropertyData);

  if (isLoading) {
    return <FuseLoading />;
  }

  if (isError) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.1 } }}
        className="flex flex-col flex-1 items-center justify-center h-full"
      >
        <ClienttErrorPage message={"Error occurred while retriving products"} />
      </motion.div>
    );
  }

  if (!estatePropertyData) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.1 } }}
        className="flex flex-col flex-1 items-center justify-center h-full"
      >
        <Typography color="text.secondary" variant="h5">
          No listing with this id
        </Typography>
      </motion.div>
    );
  }

  return (
    <div className="flex-auto p-8 sm:p-12 ">
      <div className="h-7xl min-h-7xl max-h-7xl ">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 px-0">
          {/* Put Booking Data Here */}
          <div className="col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <img
                src={
                  estatePropertyData?.listingImages?.[0]
                    ? estatePropertyData.listingImages[0]?.url
                    : "https://placehold.co/600x400"
                }
                alt="Indoor pool area"
                className="w-full h-[230px] rounded-8 object-cover"
              />
              <img
                src={
                  estatePropertyData?.listingImages?.[1]
                    ? estatePropertyData.listingImages[1]?.url
                    : "https://placehold.co/600x400"
                }
                alt="Luxurious lobby area"
                className="w-full h-[230px] rounded-8 object-cover"
              />
            </div>
            <div className="bg-white px-6 py-4 mt-4 shadow-md">
              <div className="flex items-center justify-between px-2"></div>
              <h1 className="text-2xl font-bold mt-2 px-2">{estatePropertyData?.title}</h1>
              {locationLabel(estatePropertyData) && (
                <p className="text-gray-500 mt-1 px-2 text-sm">📍 {locationLabel(estatePropertyData)}</p>
              )}
              {estatePropertyData?.numReviews > 0 && (
                <div className="flex items-center gap-1 mt-1 px-2">
                  <Rating value={estatePropertyData.rating} readOnly size="small" precision={0.5} />
                  <Typography variant="body2" className="text-gray-500">
                    ({estatePropertyData.numReviews} review{estatePropertyData.numReviews === 1 ? "" : "s"})
                  </Typography>
                </div>
              )}
              <p className="text-gray-600 mt-2 px-2">{estatePropertyData?.shortDescription}</p>
              <div className="flex items-center mt-2 px-2 gap-2">
                <span className="text-gray-600">Share:</span>
                <IconButton size="small" className="text-blue-600 hover:bg-blue-50">
                  <Facebook />
                </IconButton>
                <IconButton size="small" className="text-blue-400 hover:bg-blue-50">
                  <Twitter />
                </IconButton>
                <IconButton size="small" className="text-pink-600 hover:bg-pink-50">
                  <Instagram />
                </IconButton>
                <IconButton size="small" className="text-blue-700 hover:bg-blue-50">
                  <LinkedIn />
                </IconButton>
              </div>
              {/* Property Pricing & Use Case Card */}
              <div className="mt-4 bg-gradient-to-br from-orange-50 via-orange-100 to-red-50 rounded-xl p-6 border-2 border-orange-200 shadow-lg">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <Typography
                      variant="caption"
                      className="text-orange-800 font-semibold uppercase tracking-wide"
                    >
                      Price
                    </Typography>
                    <Typography variant="h4" className="font-black text-gray-900 mt-1">
                      ₦{formatCurrency(estatePropertyData?.price)}
                    </Typography>
                    {estatePropertyData?.propertyUseCase === "RENT" && (
                      <Typography variant="caption" className="text-gray-600 mt-1">
                        Per {estatePropertyData?.leaseTerm === "MONTH" ? "Month" : estatePropertyData?.leaseTerm === "WEEK" ? "Week" : "Annum"}
                      </Typography>
                    )}
                  </div>

                  {estatePropertyData?.propertyUseCase && (
                    <div className="px-4 py-2 bg-white rounded-lg shadow-sm border border-orange-200">
                      <Typography
                        variant="caption"
                        className="text-orange-700 font-semibold block text-center"
                      >
                        Use Case
                      </Typography>
                      <Typography
                        variant="body2"
                        className="text-gray-800 font-bold text-center capitalize mt-1"
                      >
                        {estatePropertyData?.propertyUseCase}
                      </Typography>
                    </div>
                  )}
                </div>

                <Divider sx={{ marginY: 2, borderColor: "rgba(234, 88, 12, 0.2)" }} />

                {/* <div className="flex gap-3">
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    sx={{
                      backgroundColor: '#ea580c',
                      color: 'white',
                      fontWeight: 'bold',
                      textTransform: 'none',
                      borderRadius: '8px',
                      padding: '12px',
                      '&:hover': {
                        backgroundColor: '#c2410c',
                      }
                    }}
                  >
                    Place a Bid
                  </Button>
                  <Button
                    fullWidth
                    variant="outlined"
                    size="large"
                    sx={{
                      borderColor: '#ea580c',
                      color: '#ea580c',
                      fontWeight: 'bold',
                      textTransform: 'none',
                      borderRadius: '8px',
                      padding: '12px',
                      borderWidth: '2px',
                      '&:hover': {
                        borderColor: '#c2410c',
                        backgroundColor: 'rgba(234, 88, 12, 0.05)',
                        borderWidth: '2px',
                      }
                    }}
                  >
                    Contact Owner
                  </Button>
                </div> */}
              </div>
            </div>

            <div className="bg-white px-6 py-6 mt-4 shadow-md rounded-lg">
              <Typography variant="h5" className="font-bold mb-4 px-2">
                Property Details
              </Typography>

              {/* Real schema fields only — no fake amenities list, this schema has no
                  amenities/features data at all */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-2">
                {[
                  { icon: "🛏️", label: estatePropertyData?.roomCount === 1 ? "Bedroom" : "Bedrooms", value: estatePropertyData?.roomCount },
                  { icon: "🛁", label: estatePropertyData?.bathroomCount === 1 ? "Bathroom" : "Bathrooms", value: estatePropertyData?.bathroomCount },
                  { icon: "🛋️", label: estatePropertyData?.sittingroomCount === 1 ? "Sitting room" : "Sitting rooms", value: estatePropertyData?.sittingroomCount },
                  ...(estatePropertyData?.sqmArea ? [{ icon: "📐", label: "sqm", value: estatePropertyData.sqmArea }] : []),
                  ...(estatePropertyData?.propertyType ? [{ icon: "🏗️", label: "Type", value: estatePropertyData.propertyType === "LAND" ? "Land" : "Building" }] : []),
                  ...(estatePropertyData?.propertyUseCase === "RENT" && estatePropertyData?.minimumLeaseTerm
                    ? [{ icon: "📅", label: "Min. lease", value: `${estatePropertyData.minimumLeaseTerm} ${(estatePropertyData.leaseTerm || "ANNUM").toLowerCase()}${estatePropertyData.minimumLeaseTerm === 1 ? "" : "s"}` }]
                    : []),
                ]
                  .filter((item) => item.value !== undefined && item.value !== null)
                  .map((item) => (
                    <div
                      key={item.label}
                      className="flex flex-col items-center gap-1 p-3 rounded-lg border border-gray-200 bg-gray-50"
                    >
                      <span className="text-xl">{item.icon}</span>
                      <Typography variant="body1" className="font-bold text-gray-900">
                        {item.value}
                      </Typography>
                      <Typography variant="caption" className="text-gray-500">
                        {item.label}
                      </Typography>
                    </div>
                  ))}
              </div>

              {estatePropertyData?.legalOwnershipDeclaration && (
                <div className="mt-4 mx-2 flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2">
                  <CheckCircle sx={{ fontSize: "1.1rem" }} />
                  <Typography variant="body2" className="font-medium">
                    Legal ownership declared by the listing agent
                    {estatePropertyData?.documentReferenceNumber
                      ? ` (Ref: ${estatePropertyData.documentReferenceNumber})`
                      : ""}
                  </Typography>
                </div>
              )}
            </div>

            <div className="bg-white px-6 py-4 mt-4 shadow-md">
              <h2 className="text-xl font-bold px-2">Gallery</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 px-2">
                {estatePropertyData?.listingImages?.map((img, index) => (
                  <div
                    key={img?.public_id}
                    className="cursor-pointer transition-transform hover:scale-105"
                    onClick={() => setGalleryOpen(true)}
                  >
                    <img
                      src={img?.url}
                      alt={`Gallery image ${index + 1}`}
                      className="w-full h-[130px] rounded-8 gap-4 object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Image Gallery Modal */}
            <ImageGalleryView
              open={galleryOpen}
              onClose={() => setGalleryOpen(false)}
              images={estatePropertyData?.listingImages || []}
              propertyData={{
                title: estatePropertyData?.title,
                shortDescription: estatePropertyData?.shortDescription,
                rating: estatePropertyData?.rating,
                reviewCount: estatePropertyData?.numReviews,
              }}
            />
            <div className="bg-white px-6 py-4 mt-4 shadow-md">
              <ProductDetailsInfo
                // data={estatePropertyData}
                propertyData={{
                  title: estatePropertyData?.title,
                  description: estatePropertyData?.description,
                  shortDescription: estatePropertyData?.shortDescription,
                  rating: estatePropertyData?.rating,
                  reviewCount: estatePropertyData?.numReviews,
                }}
              />
            </div>

            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
          </div>
        </div>
      </div>
    </div>
  );
}

export default DemoContent;

/** The property description. The sample reviews and the review form that saved nothing were removed (launch-70). */
const ProductDetailsInfo = ({ propertyData }) => {
  return (
    <div className="px-2 py-2 rounded mb-10">
      <h5 className="text-[#000] text-[14px] px-3 pt-10 pb-2 border-b leading-5 font-[600] 800px:text-[20px]">
        Description
      </h5>
      <div className="p-6">
        <Typography variant="body2" className="text-gray-600 mb-2">
          {propertyData?.description}
        </Typography>
      </div>
    </div>
  );
};
