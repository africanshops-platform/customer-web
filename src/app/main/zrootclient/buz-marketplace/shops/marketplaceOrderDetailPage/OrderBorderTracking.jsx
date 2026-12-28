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

export default function OrderBorderTracking({ order }) {
  const steps = Array.isArray(order?.borderCrossing) ? order.borderCrossing : [];
  if (!steps.length) return null;
  const stages = [
    { label: "Packaged", done: !!order.isPacked, note: "The seller has packed it" },
    { label: "Shipped", done: !!order.isShipped, note: "It has left the seller" },
    { label: "Arrived", done: !!order.hasArrivedWarehouse, note: "At your pickup point" },
    { label: "Delivered", done: !!order.isDelivered, note: "You have it" },
  ];

  return (
    <Panel icon="📦" title="Tracking">
      <div data-testid="border-tracking">
        {stages.map((stage, i) => (
          <div
            key={stage.label}
            data-testid={`track-${stage.label.toLowerCase()}`}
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
              {stage.label === "Shipped" && <Posts steps={steps} shipped={stage.done} />}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
