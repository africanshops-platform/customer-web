import { useQuery } from "react-query";
import { getLandedEstimate } from "app/configs/data/client/clientToApiRoutes";

const naira = (n) => `₦${Number(n).toLocaleString("en-NG")}`;
const money = (value) => (value === null || value === undefined ? "not set yet" : naira(value));

function Row({ label, value, strong }) {
  return (
    <div
      className={`flex justify-between gap-3 text-xs ${strong ? "font-bold text-gray-900" : "text-gray-700"}`}
    >
      <span>{label}</span>
      <span className="text-right whitespace-nowrap">{value}</span>
    </div>
  );
}

/**
 * reg-348: an estimate of what a cross-border order costs after the border. Nothing here is charged: the buyer pays the order total
 * as usual, and duty and tax are settled at the border. Shows nothing for an order inside one country.
 */
export default function LandedEstimate({ from, to, goods, freight }) {
  const enabled =
    !!from && !!to && from !== to && goods > 0 && typeof freight === "number" && freight > 0;
  const { data } = useQuery(
    ["landed-estimate", from, to, goods, freight],
    () => getLandedEstimate({ from, to, goods, freight }),
    {
      enabled,
      staleTime: 60000,
      retry: false,
    },
  );
  const e = data?.data;

  if (!enabled || !e?.available) return null;

  const plain = e.withoutCertificate;
  const certified = e.withCertificate;
  // reg-364: NONE = the certificate changes nothing on this lane; UNCONFIRMED = it may not be honoured there.
  const preference = e.originPreference ?? "APPLIES";
  const none = preference === "NONE";
  const local = (c) =>
    c.landedLocal === null ? "" : ` ≈ ${e.currency} ${c.landedLocal.toLocaleString("en-NG")}`;

  return (
    <div
      className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-1.5"
      data-testid="landed-estimate"
    >
      <p className="text-sm font-bold text-gray-900">
        Crossing from {e.fromCountry} to {e.toCountry}
      </p>
      <p className="text-xs text-gray-600">
        Estimate only. Duty and tax are paid at the border through the carrier&apos;s agent. They
        are not part of what you pay here.
      </p>
      <Row label="Value at the border (goods, delivery, insurance)" value={naira(e.borderValue)} />
      {e.charges ? (
        // reg-411: whatever charges are switched on for this route, in order.
        e.charges.map((line) => {
          const waived = line.certificateWaives && !none;
          const differs = !none && line.amount !== line.amountWithCertificate;
          const label = waived
            ? `${line.name} without an ECOWAS origin certificate`
            : differs
              ? `${line.name}, certified goods`
              : line.name;
          return (
            <Row
              key={line.name}
              label={label}
              value={money(waived ? line.amount : line.amountWithCertificate)}
            />
          );
        })
      ) : (
        <>
          <Row
            label={none ? "Import duty" : "Import duty without an ECOWAS origin certificate"}
            value={money(plain.duty)}
          />
          <Row label={none ? "Import levies" : "Community levy"} value={money(certified.levy)} />
          <Row
            label={none ? "VAT and levies" : "VAT and levies, certified goods"}
            value={money(certified.vat)}
          />
        </>
      )}
      {!none && (
        <Row
          label="Likely landed cost, certified goods"
          value={
            certified.landed === null
              ? "not set yet"
              : `${naira(certified.landed)}${local(certified)}`
          }
          strong
        />
      )}
      <Row
        label={none ? "Likely landed cost" : "Likely landed cost, no certificate"}
        value={plain.landed === null ? "not set yet" : `${naira(plain.landed)}${local(plain)}`}
        strong
      />
      {preference === "UNCONFIRMED" && (
        <p className="text-xs text-amber-800">
          {e.toCountry} has left ECOWAS. Confirm with your carrier that the certificate is still
          accepted before relying on the certified figure.
        </p>
      )}
    </div>
  );
}
