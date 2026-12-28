/** reg-400: what the buyer is told about the agreement and their money, by where the purchase stands. */
const CONFIRMED = [
  "PAYMENT_VERIFIED",
  "PENDING_DOCUMENT_REVIEW",
  "DOCUMENTS_APPROVED",
  "AGREEMENT_PENDING",
  "AGREEMENT_UPLOADED",
  "COMPLETED",
];

export function agreementStage({ status, agreements, agreementReplaced }) {
  if (status === "COMPLETED") return "complete";
  if (status === "AGREEMENT_UPLOADED" && agreements?.length)
    return agreementReplaced ? "updated" : "ready";
  if (status === "DOCUMENTS_APPROVED" || status === "AGREEMENT_PENDING") return "preparing";
  return null;
}

/** The three steps to the seller being paid. "Done" on the last one only when the server says the seller was paid. */
export function sellerSteps({ status, sellerPaid }) {
  const confirmed = CONFIRMED.includes(status);
  let agreements = "After that";
  if (status === "COMPLETED") agreements = "Done";
  else if (status === "AGREEMENT_UPLOADED") agreements = "Being checked";
  else if (confirmed) agreements = "Next";
  return [
    ["Our finance team confirms your money arrived", confirmed ? "Done" : "Waiting"],
    ["Every agreement is signed and settled", agreements],
    ["The seller is paid", sellerPaid ? "Done" : "Not yet"],
  ];
}

export const moneyIsHeld = ({ status, sellerPaid, totalAmountPaid }) =>
  CONFIRMED.includes(status) && !sellerPaid && totalAmountPaid > 0;
