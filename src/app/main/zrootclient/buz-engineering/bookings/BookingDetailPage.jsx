import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  CircularProgress,
  Button,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from "@mui/material";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import { toast } from 'app/shared-components/toast';
import { usePaystackPayment } from "react-paystack";
import { useQueryClient } from "react-query";
import { createEngineeringCheckoutIntentApi } from "app/configs/data/client/RepositoryAuthClient";
import useCheckoutIntentPay from "../../checkout-intent/useCheckoutIntentPay";
import { PayFromWallet } from "app/shared-components/payment/wallet-pay";
import PaymentChoice from "app/shared-components/payment/PaymentChoice";
import usePaymentOptions from "app/shared-components/payment/usePaymentOptions";
import useCheckoutFeeQuote from "../../checkout-intent/useCheckoutFeeQuote";
import { FEE_LABEL, nairaText, payableKobo, payButtonLabel } from "../../checkout-intent/checkoutFee";
import FuseSvgIcon from "@fuse/core/FuseSvgIcon";
import PaymentProcessingOverlay from "app/shared-components/payment/PaymentProcessingOverlay";
import { showsConfirmCover } from "../../checkout-intent/checkoutIntentFlow";
import { useAppSelector } from "app/store/hooks";
import { selectUser } from "src/app/auth/user/store/userSlice";
import {
  useGetServiceBooking,
  useGetRepairJobForBooking,
  useCancelServiceBooking,
  useVerifyEngineeringBookingPayment,
  useEngineeringCheckoutReadiness,
} from "app/configs/data/server-calls/engineering/useServiceBookingRepo";
import { useGetRegisteredMachine } from "app/configs/data/server-calls/engineering/useMyMachinesRepo";
import useGetEngineeringShop from "app/configs/data/server-calls/engineering/useEngineeringShopRepo";
import OrderShell, { Fact, OrderHero, OrderState, Panel } from "../../shared-activity/OrderShell";
import EngineeringShopFinderMap from "../components/maps/EngineeringShopFinderMap";

const STATUS_META = {
  REQUESTED: { label: "Requested", bg: "#fff7ed", fg: "#ea580c" },
  CONFIRMED: { label: "Confirmed", bg: "#eff6ff", fg: "#2563eb" },
  IN_PROGRESS: { label: "In Progress", bg: "#f5f3ff", fg: "#7c3aed" },
  COMPLETED: { label: "Completed", bg: "#f0fdf4", fg: "#16a34a" },
  CANCELLED: { label: "Cancelled", bg: "#f9fafb", fg: "#6b7280" },
};

const NON_TERMINAL = ["REQUESTED", "CONFIRMED", "IN_PROGRESS"];

const formatNaira = (kobo) => `₦${((kobo ?? 0) / 100).toLocaleString()}`;

function RepairJobSection({ repairJob }) {
  if (!repairJob) return null;
  const parts = Array.isArray(repairJob.partsUsed) ? repairJob.partsUsed : [];

  return (
    <div className="bg-white rounded-2xl shadow-sm p-5">
      <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
        <ReceiptLongIcon sx={{ fontSize: "1.15rem", color: "#ea580c" }} /> Service summary &amp; cost
      </h3>

      {repairJob.diagnosisNotes && (
        <p className="text-gray-600 text-sm mb-3"><span className="font-semibold">Diagnosis:</span> {repairJob.diagnosisNotes}</p>
      )}

      {parts.length > 0 && (
        <div className="flex flex-col gap-2 mb-3">
          {parts.map((p, i) => (
            <div key={i} className="flex items-center justify-between text-sm border-b border-gray-100 pb-2">
              <span className="text-gray-700">{p.partName} {p.quantity > 1 ? `× ${p.quantity}` : ""}</span>
              <span className="font-semibold text-gray-900">{formatNaira((p.unitCostKobo || 0) * (p.quantity || 1))}</span>
            </div>
          ))}
        </div>
      )}

      {repairJob.laborCostKobo != null && (
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-700">Labor</span>
          <span className="font-semibold text-gray-900">{formatNaira(repairJob.laborCostKobo)}</span>
        </div>
      )}

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
        <span className="font-bold text-gray-900">Total</span>
        <span className="font-black text-xl" style={{ color: "#ea580c" }}>{formatNaira(repairJob.totalCostKobo)}</span>
      </div>
    </div>
  );
}

/**
 * E7 (2026-10-01) — pays the quoted RepairJob invoice. Only ever shown once
 * a shop has logged a quote against a still-CONFIRMED booking — payment is
 * what unlocks the shop moving to IN_PROGRESS (backend-enforced 402
 * otherwise). Mirrors ReviewReservation.jsx's PaystackButton wiring exactly,
 * including the mandatory payment-readiness poll-and-disable gate
 * (CLAUDE.md standing rule, 2026-09-25).
 */
function PayInvoiceSection({ booking, repairJob, user }) {
  const verifyPayment = useVerifyEngineeringBookingPayment();
  const readiness = useEngineeringCheckoutReadiness();
  const { VITE_PAYSTACK_PUBLIC_KEY } = import.meta.env;
  const queryClient = useQueryClient();
  const invoiceKobo = repairJob?.totalCostKobo || 0;
  // F29 3.4: the server reads the invoice itself and adds the customer-paid Transaction fee when a policy is on; the page names only the booking.
  const feeQuote = useCheckoutFeeQuote(invoiceKobo);
  const payKobo = payableKobo(invoiceKobo, feeQuote.feeKobo);
  // reg-170: the ways to pay sit under the title, each saying what it costs; the chosen one opens its own Pay area (the wallet one is a blocking dialog).
  const [method, setMethod] = useState("");
  const payments = usePaymentOptions([]);
  const legacyPay = usePaystackPayment({
    reference: `EB${booking.id}`,
    email: user?.email,
    amount: invoiceKobo,
    metadata: { userId: user?.id, bookingId: booking.id },
    publicKey: VITE_PAYSTACK_PUBLIC_KEY,
  });
  const { payPhase, handlePay } = useCheckoutIntentPay({
    cartKey: booking.id,
    createIntentApi: createEngineeringCheckoutIntentApi,
    buildOrder: () => ({}),
    startLegacy: () => legacyPay({ onSuccess: (ref) => verifyPayment.mutate({ bookingId: booking.id, reference: ref?.reference, paymentResult: ref }), onClose: () => {} }),
    onBooked: () => {
      toast.success("Payment confirmed — the shop can now start work.");
      queryClient.invalidateQueries(["__myBooking", booking.id]);
      queryClient.invalidateQueries("__myBookings");
    },
    canPay: () => !(readiness.data?.healthy === false || verifyPayment.isLoading || feeQuote.isFetching),
  });

  if (booking.status !== "CONFIRMED" || !repairJob) return null;

  if (booking.isPaid) {
    return (
      <div className="bg-green-50 border border-green-100 rounded-2xl p-5 flex items-center gap-3">
        <FuseSvgIcon size={24} className="text-green-600">heroicons-outline:check-circle</FuseSvgIcon>
        <p className="text-sm font-semibold text-green-800">
          Invoice paid — waiting for the shop to start work.
        </p>
      </div>
    );
  }

  const amountKobo = repairJob.totalCostKobo || 0;
  const notReady = readiness.data?.healthy === false;

  const onSuccess = (paystackResponse) => {
    verifyPayment.mutate({
      bookingId: booking.id,
      reference: paystackResponse?.reference,
      paymentResult: paystackResponse,
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm p-5">
      {/* Card charged, confirming with the server: the same "Processing Payment..." cover the hotel booking shows. Held until the booking reads as paid so the Pay button never flashes back. */}
      <PaymentProcessingOverlay open={verifyPayment.isLoading || showsConfirmCover(payPhase) || (verifyPayment.isSuccess && !booking.isPaid)} />
      <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
        <ReceiptLongIcon sx={{ fontSize: "1.15rem", color: "#ea580c" }} /> Pay this invoice to start work
      </h3>
      {!notReady && invoiceKobo > 0 && (
        <PaymentChoice options={payments} selected={method} onSelect={setMethod} cartKobo={invoiceKobo} cardFeeKobo={feeQuote.feeKobo} />
      )}
      {/* reg-170: pay from the wallet (free: no Transaction fee), in a dialog that blocks the page until the shop is told. */}
      {!notReady && invoiceKobo > 0 && method === "WALLET" && (
        <div className="mt-3">
          <PayFromWallet
            modal
            kind="ENGINEERING"
            reservationId={booking.id}
            amountKobo={invoiceKobo}
            onUseCard={() => setMethod("PAYSTACK")}
            onPaid={() => {
              toast.success("Paid from your wallet — the shop can now start work.");
              queryClient.invalidateQueries(["__myBooking", booking.id]);
              queryClient.invalidateQueries("__myBookings");
            }}
          />
        </div>
      )}
      {method === "PAYSTACK" && (
        <button
          type="button"
          className="mt-3 w-full py-3 sm:py-4 rounded-xl font-bold text-sm sm:text-base transition-all duration-300"
          style={{
            background: notReady || verifyPayment.isLoading
              ? "linear-gradient(135deg, #fed7aa 0%, #fdba74 100%)"
              : "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
            color: notReady || verifyPayment.isLoading ? "#9ca3af" : "white",
            border: "none",
            cursor: notReady || verifyPayment.isLoading ? "not-allowed" : "pointer",
          }}
          onClick={handlePay}
          disabled={notReady || verifyPayment.isLoading || feeQuote.isFetching || payPhase !== "idle"}
        >
          {payButtonLabel(payPhase, `🔒 Pay ${formatNaira(payKobo)}`)}
        </button>
      )}
      {method === "PAYSTACK" && feeQuote.feeKobo > 0 && (
        <Typography variant="caption" className="mt-2 block text-center" sx={{ color: "#6b7280" }}>
          Includes a ₦{nairaText(feeQuote.feeKobo)} {FEE_LABEL.toLowerCase()}
        </Typography>
      )}
      {notReady && (
        <Typography variant="body2" className="mt-3 text-center" sx={{ color: "#dc2626", fontWeight: 600 }}>
          We can't confirm payment services are ready right now. Please try again shortly.
        </Typography>
      )}
    </div>
  );
}

function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = useAppSelector(selectUser);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    if (!currentUser?.name) navigate("/sign-in");
  }, [currentUser?.name, navigate]);

  const isAuthed = Boolean(currentUser?.name);
  const { data: bookingResp, isLoading, isError } = useGetServiceBooking(isAuthed ? id : undefined);
  const booking = bookingResp?.data;

  // E7 (2026-10-01) — a quote can now exist from CONFIRMED onward (the shop
  // logs it before the customer pays), not only once COMPLETED.
  const repairJobEligible = ["CONFIRMED", "IN_PROGRESS", "COMPLETED"].includes(booking?.status);
  const { data: repairJobResp } = useGetRepairJobForBooking(repairJobEligible ? id : undefined);
  const repairJob = repairJobResp?.data;

  const { data: machineResp } = useGetRegisteredMachine(booking?.machineId);
  const machine = machineResp?.data;

  const { data: shopResp } = useGetEngineeringShop(booking?.shopId);
  const shop = shopResp?.data;

  const { mutate: cancelBooking, isLoading: cancelling } = useCancelServiceBooking();

  if (!isAuthed) return null;

  if (isLoading || isError || !booking) {
    return (
      <OrderShell kind="repairs" noun="repair job" help={{ type: "REPAIR", id }}>
        <OrderState noun="repair job" isLoading={isLoading} isError={isError} missing />
      </OrderShell>
    );
  }

  const canCancel = NON_TERMINAL.includes(booking.status);
  const mapPin =
    booking.serviceLocationMode === "ON_SITE" && booking.siteLatitude != null
      ? { id: "site", name: booking.siteAddress || "Breakdown location", latitude: booking.siteLatitude, longitude: booking.siteLongitude }
      : shop && shop.latitude != null
        ? shop
        : null;

  const confirmCancel = () => {
    cancelBooking(
      { bookingId: booking.id, cancellationReason: cancelReason || "Cancelled by customer" },
      { onSuccess: () => { setCancelOpen(false); setCancelReason(""); } },
    );
  };

  const meta = STATUS_META[booking.status] || STATUS_META.REQUESTED;
  const reached = ["REQUESTED", "CONFIRMED", "IN_PROGRESS", "COMPLETED"].indexOf(booking.status);
  const onSite = booking.serviceLocationMode === "ON_SITE";

  return (
    <OrderShell
      kind="repairs"
      noun="repair job"
      help={{ type: "REPAIR", id: booking.id || id }}
      aside={
        mapPin ? (
          <div className="agd-map">
            <EngineeringShopFinderMap shops={[mapPin]} userPosition={null} />
          </div>
        ) : null
      }
    >
      <OrderHero
        icon="🔧"
        title={shop?.name || "Repair shop"}
        sub={machine?.nickname || "Unnamed machine"}
        state={booking.isSealed ? "Completed · Settled" : meta.label}
        tone={booking.status === "COMPLETED" ? "green" : booking.status === "CANCELLED" ? "grey" : "amber"}
        steps={
          booking.status === "CANCELLED"
            ? null
            : ["Requested", "Confirmed", "In progress", "Completed"].map((label, i) => ({ label, done: i <= reached }))
        }
      />

      <Panel icon="📋" title="Booking">
        <Fact label="Service type">{booking.serviceType && booking.serviceType.charAt(0) + booking.serviceType.slice(1).toLowerCase()}</Fact>
        <Fact label="Requested date">{booking.requestedDate && new Date(booking.requestedDate).toLocaleDateString("en-GB", { dateStyle: "long" })}</Fact>
        <Fact label="Location">{onSite ? "Shop comes to me" : "I bring it to the shop"}</Fact>
        <Fact label="Address">{booking.siteAddress}</Fact>
        {booking.status === "CANCELLED" && <Fact label="Cancelled because">{booking.cancellationReason}</Fact>}
      </Panel>

      {booking.customerNotes && (
        <Panel icon="📝" title="Your notes">
          <p>{booking.customerNotes}</p>
        </Panel>
      )}

      <RepairJobSection repairJob={repairJob} />

      <PayInvoiceSection booking={booking} repairJob={repairJob} user={currentUser} />

      {!booking.customerNotes && !repairJob && !canCancel && (
        <Panel>
          <p>
            {booking.status === "COMPLETED"
              ? "This service is complete. The shop didn't log a detailed cost breakdown for it."
              : "Nothing further to show for this booking yet."}
          </p>
        </Panel>
      )}

      {canCancel && (
        <div className="agd-acts">
          <button type="button" className="agd-btn danger" onClick={() => setCancelOpen(true)}>Cancel booking</button>
        </div>
      )}

      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Cancel this booking?</DialogTitle>
        <DialogContent className="flex flex-col gap-3 pt-2">
          <TextField
            label="Reason (optional)"
            fullWidth
            multiline
            minRows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions className="px-6 pb-4">
          <Button onClick={() => setCancelOpen(false)} disabled={cancelling}>Keep booking</Button>
          <Button variant="contained" color="error" onClick={confirmCancel} disabled={cancelling}>
            {cancelling ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Cancel booking"}
          </Button>
        </DialogActions>
      </Dialog>
    </OrderShell>
  );
}

export default BookingDetailPage;
