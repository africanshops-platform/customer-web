/**
 * reg-162: what a guest paid for a stay, split for the screen.
 * totalPrice is the stay price in whole naira, before VAT. The guest pays price + 7.5% VAT, plus ONE Transaction fee when a fee applies.
 * The amount actually charged is kept on the reservation as paymentResult.amount (kobo). Nothing here reads taxPrice, whose unit changed.
 * Customers see one "Transaction fee" only: never a split of it.
 */
export function stayMoney(reservation) {
  const price = Number(reservation?.totalPrice ?? 0);
  const vat = Math.round(price * 0.075);
  const chargedKobo = Number(reservation?.paymentResult?.amount);
  const charged = Number.isFinite(chargedKobo) && chargedKobo > 0 ? chargedKobo / 100 : null;
  const feeRaw = charged == null ? 0 : charged - price - vat;
  // A few kobo of rounding is not a fee.
  const fee = feeRaw > 0.5 ? Math.round(feeRaw * 100) / 100 : 0;
  return { price, vat, fee, total: charged ?? price + vat, hasCharged: charged != null };
}
