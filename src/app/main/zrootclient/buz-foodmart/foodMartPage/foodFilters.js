/** Every restaurant filter and its empty value. They live in the address bar (reg-183), so a reload keeps them; `q` is the home page's search. */
export const FILTER_DEFAULTS = { q: "", title: "", address: "", category: "", mode: "", country: "", state: "", lga: "", district: "", open: "", rating: "", sort: "new" };

/** Turns the filter values into the listing API's parameters, leaving out everything that is empty (nothing is sent as "undefined"). */
export function apiFiltersFrom(v) {
  const f = {};
  const title = v.title || v.q;
  if (title) f.title = title;
  if (v.address) f.address = v.address;
  if (v.category) f.foodMartCategory = v.category;
  if (v.mode) f.operationMode = v.mode;
  if (v.country) f.foodMartCountry = v.country;
  if (v.state) f.foodMartState = v.state;
  if (v.lga) f.foodMartLga = v.lga;
  if (v.district) f.foodDistrict = v.district;
  if (v.open === "1") f.openNow = "true";
  if (v.rating) f.minRating = v.rating;
  if (v.sort && v.sort !== "new") f.sort = v.sort;
  return f;
}

