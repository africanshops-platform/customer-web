import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Button, Typography } from "@mui/material";
import { eachDayOfInterval, format } from "date-fns";
import { useAppSelector } from "app/store/hooks";
import { selectUser } from "src/app/auth/user/store/userSlice";
import {
  useCreateReservationOnRoom,
  useGetReservationsOnRoom,
} from "app/configs/data/server-calls/auth/userapp/a_bookings/use-reservations";
import { Calender } from "../../bookings-components/calender";
import RoomDetailsModal from "../../bookings-components/property-rooms/RoomDetailsModal";
import { formatCurrency } from "src/app/main/vendors-shop/PosUtils";
import { maxGuests, clampGuests } from "../../user-reservations/stayGuests";
import { stayBreakdown, overlapsTaken } from "../stayBooking";

const naira = (n) => `₦${formatCurrency(n)}`;
const label = (d) => format(new Date(d), "EEE d MMM");
const todayRange = () => ({ startDate: new Date(), endDate: new Date(), key: "selection" });

/**
 * One sticky booking card (reg-194): pick the room, pick the nights on a calendar that greys out the taken ones, see nights x price,
 * VAT and the total, then Reserve. Nothing is charged here: the guest pays on the next screen, where the one Transaction fee (if any)
 * is shown. A whole-property listing (no rooms) uses the page's own dates and reserve.
 */
function StayBookingCard({ listing, wholeProps }) {
  const [guests, setGuests] = useState(1);
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);
  const rooms = listing?.isRentIndividualRoom ? listing?.rooms || [] : [];
  const roomMode = rooms.length > 0;

  const [roomId, setRoomId] = useState(rooms[0]?.id || "");
  const [range, setRange] = useState(todayRange);
  const [modalRoom, setModalRoom] = useState(null);
  const room = rooms.find((r) => r.id === roomId) || rooms[0];

  const { data: onRoom } = useGetReservationsOnRoom(roomMode ? room?.id : undefined);
  const { mutate: reserveRoom, isLoading: reserving } = useCreateReservationOnRoom();

  const takenRoom = useMemo(() => {
    const out = [];
    (onRoom?.data?.reservationsOnRoom || []).forEach((r) => {
      out.push(...eachDayOfInterval({ start: new Date(r.startDate), end: new Date(r.endDate) }));
    });
    return out;
  }, [onRoom]);

  const taken = roomMode ? takenRoom : wholeProps?.disabledDates || [];
  const dates = roomMode ? range : wholeProps?.dateRange;
  const unit = roomMode ? room?.price : listing?.price;
  const b = stayBreakdown(unit, dates?.startDate, dates?.endDate);
  const clash = overlapsTaken(dates?.startDate, dates?.endDate, taken);
  const guestMax = maxGuests(roomMode, listing?.guestCount);
  const guestN = clampGuests(guests, guestMax);
  const canReserve = b.nights >= 1 && !clash && !(roomMode ? reserving : wholeProps?.disabled);

  const reserve = () => {
    if (!user?.name) {
      navigate("/sign-in");
      return;
    }
    if (!roomMode) {
      wholeProps?.onSubmit?.({ guestCount: guestN });
      return;
    }
    reserveRoom({
      totalPrice: b.stay,
      startDate: new Date(dates.startDate),
      endDate: new Date(dates.endDate),
      listingId: listing.id,
      bookingPropertyName: listing.title,
      bookingPropertyAddress: listing.propertyAddress,
      roomOnPropertyId: room.id,
      merchantId: listing.shop,
      guestCount: guestN,
    });
  };

  return (
    <div data-testid="stay-booking-card" className="bg-white rounded-2xl border border-neutral-200 overflow-hidden" style={{ boxShadow: "0 10px 30px rgba(0,0,0,.08)" }}>
      <div className="px-16 pt-16 pb-8">
        <Typography sx={{ fontSize: "1.6rem", fontWeight: 900, color: "#111827" }}>
          {naira(unit)} <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#6b7280" }}>/ night</span>
        </Typography>
      </div>

      {roomMode && (
        <div className="px-16 pb-8">
          <Typography sx={{ fontSize: 11, fontWeight: 900, letterSpacing: ".06em", color: "#a8a29e", textTransform: "uppercase", mb: 0.5 }}>Room</Typography>
          <div className="flex flex-col gap-4" role="radiogroup" aria-label="Choose a room">
            {rooms.map((r) => {
              const on = r.id === room?.id;
              return (
                <div key={r.id} className="flex items-center gap-8">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => {
                      setRoomId(r.id);
                      setRange(todayRange());
                    }}
                    className="flex-1 flex items-center justify-between text-left rounded-xl px-12 py-8"
                    style={{ border: `2px solid ${on ? "#ea580c" : "#eee8df"}`, background: on ? "#fff7ed" : "#fff", cursor: "pointer" }}
                  >
                    <span style={{ fontWeight: 800, fontSize: 14, color: "#292524" }}>{r.title}</span>
                    <span style={{ fontWeight: 900, fontSize: 13, color: "#c2410c" }}>{naira(r.price)}</span>
                  </button>
                  <button type="button" onClick={() => setModalRoom(r)} style={{ fontSize: 12, fontWeight: 800, color: "#c2410c", cursor: "pointer", background: "none", border: 0 }}>
                    Details
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="px-16 pb-8" data-testid="guest-stepper">
        <div className="flex items-center justify-between">
          <div>
            <Typography sx={{ fontSize: 11, fontWeight: 900, letterSpacing: ".06em", color: "#a8a29e", textTransform: "uppercase" }}>Guests</Typography>
            <Typography sx={{ fontSize: 12, color: "#78716c" }}>{roomMode ? `A room sleeps up to ${guestMax}` : `This place sleeps up to ${guestMax}`}</Typography>
          </div>
          <div className="flex items-center gap-12 rounded-full" style={{ border: "1px solid #fdba74", background: "#fff7ed", padding: "4px 6px" }}>
            <button type="button" aria-label="Fewer guests" disabled={guestN <= 1} onClick={() => setGuests(guestN - 1)} style={{ width: 30, height: 30, borderRadius: "50%", border: "1px solid #fdba74", background: "#fff", color: "#c2410c", fontWeight: 900, cursor: guestN <= 1 ? "not-allowed" : "pointer", opacity: guestN <= 1 ? 0.4 : 1 }}>−</button>
            <b data-testid="guest-count" style={{ fontSize: 16, minWidth: 14, textAlign: "center" }}>{guestN}</b>
            <button type="button" aria-label="More guests" disabled={guestN >= guestMax} onClick={() => setGuests(guestN + 1)} style={{ width: 30, height: 30, borderRadius: "50%", border: 0, background: "#c2410c", color: "#fff", fontWeight: 900, cursor: guestN >= guestMax ? "not-allowed" : "pointer", opacity: guestN >= guestMax ? 0.4 : 1 }}>+</button>
          </div>
        </div>
        <Typography sx={{ fontSize: 11.5, color: "#78716c", mt: 0.5 }}>Count everyone who will stay the night. The host may ask to see ID for each guest at check-in.</Typography>
      </div>

      <div className="px-8">
        <Calender
          value={dates}
          disabledDates={taken}
          onChange={(v) => (roomMode ? setRange(v?.selection) : wholeProps?.onChangeDate?.(v?.selection))}
        />
      </div>
      {taken.length > 0 && (
        <Typography sx={{ fontSize: 12, color: "#78716c", px: 2, pb: 1 }}>Nights that are already taken are greyed out, so you never pick one that is gone.</Typography>
      )}

      <div className="px-16 py-12 border-t border-neutral-200">
        {b.nights >= 1 ? (
          <>
            <Typography sx={{ fontSize: 13, color: "#57534e", mb: 1, fontWeight: 700 }}>{`${label(dates.startDate)} → ${label(dates.endDate)}`}</Typography>
            <Row k={`${b.nights} ${b.nights === 1 ? "night" : "nights"} × ${naira(b.unitPrice)}`} v={naira(b.stay)} />
            <Row k="Taxes (VAT 7.5%)" v={naira(b.vat)} />
            <Row k="Transaction fee" v="Shown at payment" muted />
            <div className="flex justify-between items-center pt-8 mt-4 border-t border-neutral-200" style={{ fontWeight: 900, fontSize: 18 }}>
              <span>Total</span>
              <span style={{ color: "#c2410c" }}>{naira(b.total)}</span>
            </div>
          </>
        ) : (
          <Typography sx={{ fontSize: 13.5, color: "#78716c" }}>Pick your check-in and check-out days to see the price.</Typography>
        )}
        {clash && <Typography sx={{ fontSize: 12.5, color: "#b91c1c", fontWeight: 700, mt: 1 }}>Some of those nights are taken. Pick other days.</Typography>}
      </div>

      <div className="px-16 pb-16">
        <Button
          fullWidth
          size="large"
          disabled={!canReserve}
          onClick={reserve}
          sx={{ height: 50, textTransform: "none", fontWeight: 800, fontSize: 16, borderRadius: "12px", color: "#fff", backgroundColor: "#ea580c", "&:hover": { backgroundColor: "#c2410c" }, "&:disabled": { backgroundColor: "#d6d3d1", color: "#fff" } }}
        >
          Reserve
        </Button>
        <Typography sx={{ fontSize: 12, color: "#78716c", textAlign: "center", mt: 1 }}>
          You are not charged yet. You pay on the next step.
        </Typography>
      </div>

      <RoomDetailsModal
        open={Boolean(modalRoom)}
        onClose={() => setModalRoom(null)}
        room={modalRoom}
        onViewAvailableDates={() => {
          if (modalRoom) {
            setRoomId(modalRoom.id);
            setRange(todayRange());
          }
          setModalRoom(null);
        }}
      />
    </div>
  );
}

const Row = ({ k, v, muted }) => (
  <div className="flex justify-between py-2" style={{ fontSize: 14 }}>
    <span style={{ color: "#57534e" }}>{k}</span>
    <span style={{ fontWeight: muted ? 600 : 800, color: muted ? "#a8a29e" : "#292524" }}>{v}</span>
  </div>
);

export default StayBookingCard;
