import { MapTiles } from "../../../shared-near/defaultMap";
import { useEffect, useMemo, useState } from "react";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import NavLinkAdapter from "@fuse/core/NavLinkAdapter";
import { Typography, Chip } from "@mui/material";
import { formatCurrency } from "src/app/main/vendors-shop/PosUtils";
import { groupByLocation } from "src/app/main/zrootclient/shared-near/nearby";
import { NearbyOverlays, StackMarkers, chipIcon } from "src/app/main/zrootclient/shared-near/NearbyMapLayers";

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom orange marker icon (same brand mark used by the bookings map)
const customIcon = new L.Icon({
  iconUrl:
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCAzMiA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTE2IDQ4QzE2IDQ4IDMyIDI5LjMzMzMgMzIgMTZDMzIgNy4xNjM0NCAyNC44MzY2IDAgMTYgMEM3LjE2MzQ0IDAgMCA3LjE2MzQ0IDAgMTZDMCAyOS4zMzMzIDE2IDQ4IDE2IDQ4WiIgZmlsbD0iI0VBNTgwQyIvPgo8Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSI4IiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K",
  iconSize: [32, 48],
  iconAnchor: [16, 48],
  popupAnchor: [0, -48],
});

function priceSuffix(item) {
  if (item?.propertyUseCase !== "RENT") return "";
  if (item?.leaseTerm === "MONTH") return "/mo";
  if (item?.leaseTerm === "WEEK") return "/wk";
  return "/yr";
}

/**
 * MapBounds Component
 * Automatically adjusts map view to fit all markers
 */
function MapBounds({ positions }) {
  const map = useMap();

  useEffect(() => {
    if (positions && positions.length > 0) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [positions, map]);

  return null;
}

/**
 * ImprovedRealEstateMap Component
 * Enhanced map with better UX using Leaflet with custom tile layers —
 * mirrors ImprovedBookingsMap.jsx so both verticals feel like one product.
 */
// The pin of the card the visitor is pointing at: bigger, dark blue, above the rest.
function pinIcon(price, active) {
  const label = String(price ? `₦${formatCurrency(price)}` : "•").replace(/[&<>"']/g, "");
  const bg = active ? "#1d4ed8" : "#f97316";
  const size = active ? "14px" : "12px";
  const pad = active ? "7px 12px" : "5px 9px";
  return L.divIcon({
    className: "",
    html: `<div style="display:inline-block;transform:translate(-50%,-100%) scale(${active ? 1.12 : 1});background:${bg};color:#fff;font:700 ${size} sans-serif;padding:${pad};border-radius:999px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,${active ? 0.55 : 0.4});white-space:nowrap">${label}</div>`,
    iconSize: [0, 0],
  });
}

function ImprovedRealEstateMap({ items, near = null, radiusKm = null, userPoint = null, activeId = null }) {
  const [selectedProperty, setSelectedProperty] = useState(null);

  // Calculate center and bounds from items
  const { center, positions } = useMemo(() => {
    if (!items || items.length === 0) {
      // Default center (Nigeria — Lagos coordinates); with near-me on, centre on the search point instead
      return {
        center: near?.point ? [near.point.lat, near.point.lng] : [6.5244, 3.3792],
        positions: near?.point ? [[near.point.lat, near.point.lng]] : [],
      };
    }

    const validItems = items.filter(
      (item) =>
        item?.latitude && item?.longitude && !isNaN(item.latitude) && !isNaN(item.longitude),
    );

    if (validItems.length === 0) {
      return {
        center: [6.5244, 3.3792],
        positions: [],
      };
    }

    const positions = validItems.map((item) => [
      parseFloat(item.latitude),
      parseFloat(item.longitude),
    ]);
    // Always frame the search point together with the results, so a listing a few km away is never off-screen.
    if (near?.point) positions.push([near.point.lat, near.point.lng]);

    // Calculate center as average of all positions
    const avgLat = positions.reduce((sum, pos) => sum + pos[0], 0) / positions.length;
    const avgLng = positions.reduce((sum, pos) => sum + pos[1], 0) / positions.length;

    return {
      center: [avgLat, avgLng],
      positions,
    };
  }, [items, near]);

  // Listings at one spot are merged into a single count marker; lone listings keep their own marker and popup.
  const groups = useMemo(() => groupByLocation(items), [items]);
  const singles = groups.filter((g) => g.items.length === 1).map((g) => g.items[0]);
  const stacks = groups.filter((g) => g.items.length > 1);

  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden shadow-lg">
      {/* Map Header Overlay */}
      <div
        className="absolute top-0 left-0 right-0 z-[1000] p-4"
        style={{
          background: "linear-gradient(180deg, rgba(0,0,0,0.4) 0%, transparent 100%)",
        }}
      >
        <div className="flex items-center justify-between">
          <Chip
            label={`${
              items?.filter(
                (item) =>
                  item?.latitude &&
                  item?.longitude &&
                  !isNaN(item.latitude) &&
                  !isNaN(item.longitude),
              ).length || 0
            } Properties`}
            sx={{
              backgroundColor: "rgba(234, 88, 12, 0.95)",
              color: "white",
              fontWeight: "bold",
              fontSize: "0.875rem",
              backdropFilter: "blur(10px)",
            }}
          />
        </div>
      </div>

      <MapContainer
        center={center}
        zoom={positions.length > 0 ? 10 : 6}
        scrollWheelZoom={true}
        zoomControl={true}
        className="w-full h-full"
        style={{ minHeight: "100%" }}
      >
        <MapTiles />
        {/* Esri splits the light canvas into a base fill layer and a separate
            roads/borders/labels overlay -- CARTO's light_all bundled both into
            one tile. Added for parity/clarity (founder feedback 2026-09-24). */}
        

        <MapBounds positions={positions} />

        {/* Near-me: radius circle + search-point dot; several listings at one spot become one count marker */}
        <NearbyOverlays near={near} radiusKm={radiusKm} userPoint={userPoint} />
        <StackMarkers
          stacks={stacks}
          linkFor={(it) => `/realestate/listings/${it?.slug}/view`}
          priceText={(it) => (it?.price ? `₦${formatCurrency(it.price)}${priceSuffix(it)}` : "")}
        />

        {/* Markers */}
        {singles.map((item) => (
            <Marker
              key={item?.id || item?._id}
              position={[parseFloat(item.latitude), parseFloat(item.longitude)]}
              icon={pinIcon(item?.price, activeId && activeId === (item?.id || item?._id))}
              zIndexOffset={activeId && activeId === (item?.id || item?._id) ? 1000 : 0}
              eventHandlers={{
                click: () => setSelectedProperty(item?.id || item?._id),
              }}
            >
              <Popup
                maxWidth={380}
                className="custom-popup"
                onClose={() => setSelectedProperty(null)}
              >
                <div className="flex flex-col gap-4 p-3">
                  {/* Property Image */}
                  {item?.listingImages?.[0]?.url && (
                    <div className="w-full h-96 overflow-hidden rounded-xl">
                      <img
                        src={item.listingImages[0].url}
                        alt={item?.title}
                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                        style={{
                          objectFit: "cover",
                          objectPosition: "center",
                        }}
                      />
                    </div>
                  )}

                  {/* Property Details */}
                  <div className="flex flex-col gap-3">
                    <Typography
                      component={NavLinkAdapter}
                      to={`/realestate/listings/${item?.slug}/view`}
                      sx={{
                        fontWeight: 700,
                        fontSize: "1.375rem",
                        color: "#111827",
                        textDecoration: "none",
                        lineHeight: 1.3,
                        "&:hover": {
                          color: "#ea580c",
                          textDecoration: "underline",
                        },
                      }}
                    >
                      {item?.title}
                    </Typography>

                    {item?.roomCount && (
                      <Typography
                        sx={{
                          fontSize: "1.125rem",
                          color: "#6b7280",
                          fontWeight: 500,
                        }}
                      >
                        🛏️ {item.roomCount} {item.roomCount === 1 ? "Bedroom" : "Bedrooms"}
                        {item?.bathroomCount ? ` • 🛁 ${item.bathroomCount} Bath${item.bathroomCount === 1 ? "" : "s"}` : ""}
                      </Typography>
                    )}

                    {/* Price */}
                    <div className="flex items-baseline gap-2 mt-2 p-3 bg-orange-50 rounded-lg">
                      <Typography
                        sx={{
                          fontWeight: 800,
                          fontSize: "1.625rem",
                          color: "#ea580c",
                        }}
                      >
                        ₦{formatCurrency(item?.price)}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: "1.125rem",
                          color: "#6b7280",
                          fontWeight: 500,
                        }}
                      >
                        {priceSuffix(item)}
                      </Typography>
                    </div>

                    {/* View Details Link */}
                    <Typography
                      component={NavLinkAdapter}
                      to={`/realestate/listings/${item?.slug}/view`}
                      sx={{
                        fontSize: "1.125rem",
                        fontWeight: 700,
                        color: "#ea580c",
                        textDecoration: "none",
                        marginTop: "8px",
                        padding: "8px 16px",
                        backgroundColor: "#fff7ed",
                        borderRadius: "8px",
                        textAlign: "center",
                        transition: "all 0.3s ease",
                        "&:hover": {
                          backgroundColor: "#ea580c",
                          color: "white",
                          textDecoration: "none",
                        },
                      }}
                    >
                      View Details →
                    </Typography>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>

      {/* Custom CSS for popup styling */}
      <style jsx global>{`
        .custom-popup .leaflet-popup-content-wrapper {
          border-radius: 16px;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
          padding: 0;
          overflow: hidden;
        }

        .custom-popup .leaflet-popup-content {
          margin: 0;
          min-width: 340px;
          max-width: 380px;
        }

        .custom-popup .leaflet-popup-tip {
          background: white;
        }

        .leaflet-container {
          font-family: inherit;
        }

        .custom-popup .leaflet-popup-close-button {
          font-size: 28px;
          font-weight: bold;
          color: #6b7280;
          padding: 8px 12px;
          transition: all 0.3s ease;
        }

        .custom-popup .leaflet-popup-close-button:hover {
          color: #ea580c;
          background-color: rgba(234, 88, 12, 0.1);
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}

export default ImprovedRealEstateMap;
