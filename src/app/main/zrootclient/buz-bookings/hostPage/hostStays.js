/** The address of a host's page on Stays. Only a 24-hex shop id makes a link; anything else gives none. */
export function hostPagePath(shopId) {
  return /^[a-f0-9]{24}$/i.test(String(shopId ?? "")) ? `/bookings/hosts/${shopId}/view` : null;
}

/** One host's stays: the list query with the host's shop id on it, nothing else trusted from the address. */
export function hostStaysFilters(shopId) {
  return { shop: shopId };
}

/** Keeps only this host's stays, so an older server that ignores the shop filter never shows another host's stay. */
export function onlyHostStays(listings, shopId) {
  return (listings ?? []).filter((l) => !l?.shop || String(l.shop) === String(shopId));
}
