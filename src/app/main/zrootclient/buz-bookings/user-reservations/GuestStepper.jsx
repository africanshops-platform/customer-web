import { Typography } from "@mui/material";

/**
 * reg-199: the guests stepper. `max` comes from maxGuests() (a room sleeps 2, a whole property by the listing capacity).
 */
export default function GuestStepper({ value, max, onChange, isRoom }) {
  const atMin = value <= 1;
  const atMax = value >= max;
  return (
    <div data-testid="guest-stepper">
      <div className="flex items-center justify-between">
        <div>
          <Typography sx={{ fontSize: 11, fontWeight: 900, letterSpacing: ".06em", color: "#a8a29e", textTransform: "uppercase" }}>Guests</Typography>
          <Typography sx={{ fontSize: 12, color: "#78716c" }}>{isRoom ? `A room sleeps up to ${max}` : `This place sleeps up to ${max}`}</Typography>
        </div>
        <div className="flex items-center gap-12 rounded-full" style={{ border: "1px solid #fdba74", background: "#fff7ed", padding: "4px 6px" }}>
          <button type="button" aria-label="Fewer guests" disabled={atMin} onClick={() => onChange(value - 1)} style={{ width: 30, height: 30, borderRadius: "50%", border: "1px solid #fdba74", background: "#fff", color: "#c2410c", fontWeight: 900, cursor: atMin ? "not-allowed" : "pointer", opacity: atMin ? 0.4 : 1 }}>−</button>
          <b data-testid="guest-count" style={{ fontSize: 16, minWidth: 14, textAlign: "center" }}>{value}</b>
          <button type="button" aria-label="More guests" disabled={atMax} onClick={() => onChange(value + 1)} style={{ width: 30, height: 30, borderRadius: "50%", border: 0, background: "#c2410c", color: "#fff", fontWeight: 900, cursor: atMax ? "not-allowed" : "pointer", opacity: atMax ? 0.4 : 1 }}>+</button>
        </div>
      </div>
      <Typography sx={{ fontSize: 11.5, color: "#78716c", mt: 0.5 }}>Count everyone who will stay the night. The host may ask to see ID for each guest at check-in.</Typography>
    </div>
  );
}
