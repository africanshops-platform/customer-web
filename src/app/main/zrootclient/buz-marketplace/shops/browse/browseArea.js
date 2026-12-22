/** reg-358: the server says which area the cart is limited to (`browse` on the cart reply); these turn it into list filters. */
const FIELD = {
  market: "market",
  lga: "productLga",
  state: "productState",
  country: "productCountry",
};

export const browseFilter = (area) =>
  area && FIELD[area.level] ? { [FIELD[area.level]]: area.id } : {};

/** True when the server would refuse this product for this cart. A product with no value at the level is left to the server. */
export function isOutsideCart(area, product) {
  const value = area && product?.[FIELD[area.level]];
  return Boolean(value) && String(value) !== String(area.id);
}

export const areaLabel = (area, marketName) => {
  if (!area) return "";
  if (area.level === "market") return marketName || "your cart's market";
  return `your cart's ${area.level === "lga" ? "LGA" : area.level}`;
};
