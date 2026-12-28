import { Link } from "react-router-dom";
import { agreementStage } from "./agreementState";

const card = {
  background: "#fff",
  borderRadius: 16,
  padding: 16,
  marginBottom: 12,
  boxShadow: "0 1px 3px rgba(15,42,74,.08)",
};
const pill = {
  borderRadius: 99,
  padding: "8px 16px",
  fontWeight: 800,
  fontSize: 13,
  textDecoration: "none",
  textAlign: "center",
  display: "inline-block",
  cursor: "pointer",
};
const solid = { ...pill, background: "#ea580c", color: "#fff", border: "1.5px solid #ea580c" };
const outline = { ...pill, background: "#fff", color: "#ea580c", border: "1.5px solid #ea580c" };
const day = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";

/** The links are private and short-lived, so a download is saved from the file itself; if that is refused it simply opens. */
async function download(doc) {
  try {
    const blob = await (await fetch(doc.url)).blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = doc.name;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch {
    window.open(doc.url, "_blank", "noopener");
  }
}

function Files({ agreements, sellerName }) {
  return agreements.map((doc) => (
    <div
      key={doc.url}
      className="flex flex-wrap items-center gap-10 rounded-xl p-12 mt-10"
      style={{ background: "#f4f6fa" }}
      data-testid="agreement-file"
    >
      <div className="flex-1 min-w-0" style={{ minWidth: 160 }}>
        <div className="font-bold text-14 truncate">{doc.name}</div>
        <div className="text-12" style={{ color: "#64748b" }}>
          From {sellerName || "the company"} · {day(doc.uploadedAt)}
        </div>
      </div>
      <button type="button" style={outline} onClick={() => download(doc)}>
        Download
      </button>
      <a href={doc.url} target="_blank" rel="noopener noreferrer" style={solid}>
        Open
      </a>
    </div>
  ));
}

/** The sale agreement: being prepared, ready to read, replaced, or kept with a completed purchase. */
export default function AgreementCard({ purchase, messageTo }) {
  const stage = agreementStage(purchase);

  if (!stage) return null;

  const { sellerName, agreements = [] } = purchase;
  const company = sellerName || "The company";

  if (stage === "preparing") {
    return (
      <div style={card} data-testid="agreement-preparing">
        <div className="font-extrabold text-16">📜 Your agreement is being prepared</div>
        <div className="text-13 mt-4" style={{ color: "#64748b" }}>
          Your documents are approved. {company} sends the agreement next. You do not need to do
          anything.
        </div>
      </div>
    );
  }

  if (stage === "complete") {
    return (
      <>
        <div style={{ ...card, border: "2px solid #16a34a" }} data-testid="purchase-complete">
          <div className="font-extrabold text-16">🎉 Your purchase is complete</div>
          <div className="text-13 mt-4" style={{ color: "#64748b" }}>
            Next: arrange your keys with {sellerName || "the company"}.
          </div>
          {messageTo && (
            <Link to={messageTo} className="block mt-12" style={solid}>
              Message about handover
            </Link>
          )}
        </div>
        {agreements.length > 0 && (
          <div style={card}>
            <div className="font-extrabold text-16">📜 Your agreement</div>
            <Files agreements={agreements} sellerName={sellerName} />
          </div>
        )}
      </>
    );
  }

  return (
    <div style={{ ...card, border: "2px solid #ea580c" }} data-testid="agreement-ready">
      <div className="font-extrabold text-16">
        📜 {stage === "updated" ? "Your agreement was updated" : "Your agreement is ready"}
      </div>
      <div className="text-13 mt-4" style={{ color: "#64748b" }}>
        {stage === "updated"
          ? `The company replaced the file on ${day(purchase.agreementUploadedAt)}. Read the new one.`
          : "Read it carefully. AfricanShops completes the sale after checking it."}
      </div>
      <Files agreements={agreements} sellerName={sellerName} />
      {messageTo && (
        <Link to={messageTo} className="block mt-12" style={outline}>
          Something is wrong? Tell us
        </Link>
      )}
    </div>
  );
}
