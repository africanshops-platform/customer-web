import { Panel } from "../../../shared-activity/OrderShell";

/**
 * reg-350 (ECOWAS cross-border demo): the tracking list of a cross-border order: the four stages, with the border posts under Shipped. Read only. The server sends the corridor only for an
 * order going to another country (nothing for a domestic one), and never says which admin cleared a post. Drawing: docs/ui-ux/drawings/order-tracking-border-posts-v1.html.
 */
const when = (iso) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
};

const dotBackground = (done, isNext) => {
  if (done) return "#1f9d55";
  return isNext ? "#ff8a00" : "#efe8da";
};

const dot = (size, done, isNext) => ({
  flex: "none",
  width: size,
  height: size,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: size > 22 ? 13 : 11,
  fontWeight: 700,
  background: dotBackground(done, isNext),
  color: done || isNext ? "#fff" : "#6b6358",
});

const muted = { color: "#6b6358", display: "block" };

function Posts({ steps, shipped }) {
  const next = shipped ? steps.find((s) => s.status === "PENDING") : null;
  const cleared = steps.filter((s) => s.status === "CLEARED").length;
  return (
    <div
      style={{
        marginTop: 10,
        background: "#faf8f3",
        border: "1px solid #eee7d8",
        borderRadius: 12,
        padding: 12,
      }}
    >
      <p style={{ margin: "0 0 10px", fontWeight: 600, fontSize: 12.5 }}>
        🌍 Border posts · {cleared} of {steps.length} cleared
      </p>
      {steps.map((s, i) => {
        const done = s.status === "CLEARED";
        const isNext = !!next && s.index === next.index;
        return (
          <div
            key={s.index}
            data-testid={`border-step-${s.index}`}
            style={{
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
              paddingBottom: i === steps.length - 1 ? 0 : 9,
            }}
          >
            <span aria-hidden style={dot(20, done, isNext)}>
              {done ? "\u2713" : s.index + 1}
            </span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{s.post}</div>
              <small style={muted}>
                {done
                  ? `Cleared ${when(s.clearedAt)}`
                  : isNext
                    ? "On its way here"
                    : "Not reached yet"}
              </small>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** reg-296: where the buyer collects an order that came from abroad. */
function PickupPoint({ hub, collected }) {
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([hub.name, hub.address].filter(Boolean).join(", "))}`;
  return (
    <div
      data-testid="pickup-point"
      style={{ marginTop: 14, background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 12, padding: 12 }}
    >
      {hub.receivedAt && !collected && (
        <p style={{ margin: "0 0 8px", fontWeight: 800, color: "#c2410c" }}>Your order is ready. Bring your delivery code.</p>
      )}
      <small style={muted}>Pick-up point</small>
      <div style={{ fontWeight: 700 }}>{hub.name}</div>
      {hub.address && <small style={muted}>{hub.address}</small>}
      <a href={map} target="_blank" rel="noreferrer" style={{ fontSize: 12.5, fontWeight: 700 }}>
        Open in maps
      </a>
    </div>
  );
}

export default function OrderBorderTracking({ order }) {
  const steps = Array.isArray(order?.borderCrossing) ? order.borderCrossing : [];
  if (!steps.length) return null;
  // An order through a market warehouse moves differently: the seller sends to the hub, and it only leaves the country once the hub hands it over.
  const handed = ["HANDED_TO_LOGISTICS", "COMPLETED"].includes(order.fulfillmentStage);
  const stages = order.warehouseRouted
    ? [
        { key: "sent", label: "Sent to the market warehouse", done: !!order.isShipped, note: "The seller has sent it" },
        { key: "arrived", label: "At the market warehouse", done: !!order.hasArrivedWarehouse, note: "Received in the seller's country" },
        { key: "packaged", label: "Packaged", done: !!order.isPacked, note: "Packed at the warehouse" },
        { key: "shipped", label: "Shipped", done: handed, note: "With the delivery partner", posts: true },
        ...(order.destinationHub
          ? [
              { key: "hub", label: `At ${order.destinationHub.name}`, done: !!order.destinationHub.receivedAt, note: "Waiting for you there" },
              { key: "delivered", label: "Collected", done: !!order.isDelivered, note: "You have it" },
            ]
          : [{ key: "delivered", label: "Delivered", done: !!order.isDelivered, note: "You have it" }]),
      ]
    : [
        { key: "packaged", label: "Packaged", done: !!order.isPacked, note: "The seller has packed it" },
        { key: "shipped", label: "Shipped", done: !!order.isShipped, note: "It has left the seller", posts: true },
        { key: "arrived", label: "Arrived", done: !!order.hasArrivedWarehouse, note: "At your pickup point" },
        { key: "delivered", label: "Delivered", done: !!order.isDelivered, note: "You have it" },
      ];

  return (
    <Panel icon="📦" title="Tracking">
      <div data-testid="border-tracking">
        {stages.map((stage, i) => (
          <div
            key={stage.key}
            data-testid={`track-${stage.key}`}
            style={{
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
              paddingBottom: i === stages.length - 1 ? 0 : 16,
            }}
          >
            <span aria-hidden style={dot(28, stage.done, false)}>
              {stage.done ? "\u2713" : i + 1}
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700 }}>{stage.label}</div>
              <small style={muted}>{stage.done ? stage.note : "Waiting"}</small>
              {stage.posts && <Posts steps={steps} shipped={stage.done} />}
            </div>
          </div>
        ))}
      </div>
      {order.destinationHub && <PickupPoint hub={order.destinationHub} collected={!!order.isDelivered} />}
    </Panel>
  );
}
