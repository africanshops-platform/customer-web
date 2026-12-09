import { differenceInCalendarDays, eachDayOfInterval } from "date-fns";

/** VAT on a stay, the same 7.5% the payment screens use (user-reservations/stayMoney.js). */
export const VAT_RATE = 0.075;

export function nightsBetween(start, end) {
  if (!start || !end) return 0;
  return Math.max(0, differenceInCalendarDays(new Date(end), new Date(start)));
}

/** What the card shows before reserving: nights x price, VAT, total. Whole naira, no invented fee: the Transaction fee is shown at payment. */
export function stayBreakdown(unitPrice, start, end) {
  const nights = nightsBetween(start, end);
  const price = Number(unitPrice) || 0;
  const stay = nights * price;
  const vat = Math.round(stay * VAT_RATE);
  return { nights, unitPrice: price, stay, vat, total: stay + vat };
}

/** True when any night of the chosen range is one of the taken days. */
export function overlapsTaken(start, end, takenDates = []) {
  if (!start || !end || nightsBetween(start, end) < 1) return false;
  const taken = new Set(takenDates.map((d) => new Date(d).toDateString()));
  // the guest leaves on the end day, so only the nights before it count
  const last = new Date(end);
  last.setDate(last.getDate() - 1);
  return eachDayOfInterval({ start: new Date(start), end: last }).some((d) => taken.has(d.toDateString()));
}
