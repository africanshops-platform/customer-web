import { useEffect, useMemo } from "react";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import NavLinkAdapter from "@fuse/core/NavLinkAdapter";
import { Typography, Chip } from "@mui/material";
import BuildIcon from "@mui/icons-material/Build";
import { groupByLocation } from "src/app/main/zrootclient/shared-near/nearby";
import { NearbyOverlays, StackMarkers, labelIcon } from "src/app/main/zrootclient/shared-near/NearbyMapLayers";
import { MapTiles } from "../../../shared-near/defaultMap";
import { formatDistance } from "../../utils/geo";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const NIGERIA_CENTER = [9.0765, 7.3986]; // Abuja — used only when nothing else is known yet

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
 * Repair shops on the shared near-me map (reg-428), the same look as food, bookings and real estate: orange repair chips,
 * one blue count marker for shops at the same spot, the radius circle and the search point. The shop page and the booking
 * page show it with a single shop and no search point.
 */
function EngineeringShopFinderMap({ shops, near = null, radiusKm = null, userPoint = null }) {
  const groups = useMemo(() => groupByLocation(shops), [shops]);
  const singles = groups.filter((g) => g.items.length === 1).map((g) => g.items[0]);
  const stacks = groups
    .filter((g) => g.items.length > 1)
    .map((g) => ({ ...g, items: g.items.map((shop) => ({ ...shop, title: shop.name })) }));
  const shopCount = groups.reduce((n, g) => n + g.items.length, 0);

  // The search point is always framed together with the shops, so a shop a few km away is never off-screen.
  const positions = useMemo(() => {
    const points = groups.map((g) => [g.lat, g.lng]);
    if (near?.point) points.push([near.point.lat, near.point.lng]);
    return points;
  }, [groups, near]);
  const center = near?.point ? [near.point.lat, near.point.lng] : (positions[0] ?? NIGERIA_CENTER);

  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden shadow-lg">
      <div
        className="absolute top-0 left-0 right-0 z-[1000] p-4 flex justify-end pointer-events-none"
        style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.4) 0%, transparent 100%)" }}
      >
        <Chip
          label={`${shopCount} repair shop${shopCount === 1 ? "" : "s"}`}
          sx={{
            backgroundColor: "rgba(234, 88, 12, 0.95)",
            color: "white",
            fontWeight: "bold",
            fontSize: "0.875rem",
            backdropFilter: "blur(10px)",
          }}
        />
      </div>

      <MapContainer
        center={center}
        zoom={positions.length > 0 ? 11 : 6}
        scrollWheelZoom
        zoomControl
        className="w-full h-full"
        style={{ minHeight: "100%" }}
      >
        <MapTiles />
        <MapBounds positions={positions} />

        <NearbyOverlays near={near} radiusKm={radiusKm} userPoint={userPoint} />
        <StackMarkers stacks={stacks} linkFor={(shop) => `/engineering/shops/${shop.id}`} priceText={() => ""} />

        {singles.map((shop) => (
          <Marker
            key={shop.id}
            position={[parseFloat(shop.latitude), parseFloat(shop.longitude)]}
            icon={labelIcon("🔧 Repairs")}
          >
            <Popup maxWidth={340} className="engineering-shop-popup">
              <div className="flex flex-col gap-3 p-1">
                {shop.coverImage ? (
                  <div className="w-full h-40 overflow-hidden rounded-xl">
                    <img
                      src={shop.coverImage}
                      alt={shop.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div
                    className="w-full h-40 rounded-xl flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)" }}
                  >
                    <BuildIcon sx={{ fontSize: "2.5rem", color: "#ea580c" }} />
                  </div>
                )}

                <Typography sx={{ fontWeight: 700, fontSize: "1.25rem", color: "#111827", lineHeight: 1.3 }}>
                  {shop.name}
                </Typography>

                {shop.specialties?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {shop.specialties.map((s) => (
                      <Chip key={s} label={s.replace(/_/g, " ")} size="small" sx={{ backgroundColor: "#fff7ed", color: "#ea580c", fontWeight: 600, fontSize: "0.7rem" }} />
                    ))}
                  </div>
                )}

                {[shop.ward, shop.lga, shop.state].filter(Boolean).length > 0 && (
                  <Typography sx={{ fontSize: "0.95rem", color: "#6b7280" }}>
                    📍 {[shop.ward, shop.lga, shop.state].filter(Boolean).join(", ")}
                  </Typography>
                )}

                {shop.distanceKm != null && (
                  <div className="flex items-baseline gap-1 p-2 rounded-lg" style={{ backgroundColor: "#fff7ed" }}>
                    <Typography sx={{ fontSize: "1.1rem", fontWeight: 800, color: "#ea580c" }}>
                      {formatDistance(shop.distanceKm)}
                    </Typography>
                    <Typography sx={{ fontSize: "0.85rem", color: "#6b7280" }}>away</Typography>
                  </div>
                )}

                <Typography
                  component={NavLinkAdapter}
                  to={`/engineering/shops/${shop.id}`}
                  sx={{
                    fontSize: "1rem",
                    fontWeight: 700,
                    color: "#ea580c",
                    textDecoration: "none",
                    marginTop: "4px",
                    padding: "8px 16px",
                    backgroundColor: "#fff7ed",
                    borderRadius: "8px",
                    textAlign: "center",
                    transition: "all 0.3s ease",
                    "&:hover": { backgroundColor: "#ea580c", color: "white" },
                  }}
                >
                  View shop →
                </Typography>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Plain global <style> tag — this app has no styled-jsx transform,
          so the `jsx`/`global` boolean props some other maps in this repo
          copy onto this tag are invalid DOM attributes (confirmed via a
          real React console warning); a bare <style> works identically
          here since the CSS is just injected as plain text either way. */}
      <style>{`
        .engineering-shop-popup .leaflet-popup-content-wrapper {
          border-radius: 16px;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
          padding: 0;
          overflow: hidden;
        }
        .engineering-shop-popup .leaflet-popup-content {
          margin: 0;
          min-width: 300px;
          max-width: 340px;
        }
        .engineering-shop-popup .leaflet-popup-tip {
          background: white;
        }
        .leaflet-container {
          font-family: inherit;
        }
        .engineering-shop-popup .leaflet-popup-close-button {
          font-size: 24px;
          font-weight: bold;
          color: #6b7280;
          padding: 6px 10px;
          transition: all 0.3s ease;
        }
        .engineering-shop-popup .leaflet-popup-close-button:hover {
          color: #ea580c;
          background-color: rgba(234, 88, 12, 0.1);
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}

export default EngineeringShopFinderMap;
