/**
 * reg-199: how many guests a stay is for. One room sleeps at most 2 (a double room); a whole property sleeps up to the listing's capacity.
 * The server checks the same limits again, so this only keeps the stepper honest.
 */
export const MAX_GUESTS_PER_ROOM = 2;

export function maxGuests(isRoom, capacity) {
  const cap = Number(capacity);
  const hasCap = Number.isInteger(cap) && cap > 0;
  if (isRoom) return hasCap ? Math.min(MAX_GUESTS_PER_ROOM, cap) : MAX_GUESTS_PER_ROOM;
  return hasCap ? cap : 10;
}

export function clampGuests(n, max) {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v) || v < 1) return 1;
  return Math.min(v, max);
}

/** "1 guest" / "3 guests"; empty for reservations placed before the guest count existed. */
export function guestsLabel(n) {
  const v = Number(n);
  if (!Number.isInteger(v) || v < 1) return '';
  return `${v} ${v === 1 ? 'guest' : 'guests'}`;
}
