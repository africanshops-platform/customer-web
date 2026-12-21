/**
 * reg-353: the delivery place a checkout starts on, taken from where the buyer signed up from
 * (their profile origin), so a buyer in Ghana lands on Ghana instead of an empty form or a Nigerian pick.
 * Returns { country, state, lga, market } ids, or null when the profile has no country.
 * A pickup point is only offered with the lga it belongs to, and a lga only with its state, so the lists stay consistent.
 */
export function originToDeliveryLocation(user) {
  const country = user?.countryorigin;
  if (!country) return null;
  const state = user?.stateorigin || "";
  const lga = state ? user?.lgaorigin || "" : "";
  const market = lga ? user?.pickUpOrigin || "" : "";
  return { country, state, lga, market };
}
