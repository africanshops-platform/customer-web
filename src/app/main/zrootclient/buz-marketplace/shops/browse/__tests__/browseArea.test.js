import { areaLabel, browseFilter, isOutsideCart } from "../browseArea";

const area = { level: "market", id: "m1" };

describe("browse area (reg-358)", () => {
  it("filters the list by the level the server names", () => {
    expect(browseFilter(area)).toEqual({ market: "m1" });
    expect(browseFilter({ level: "lga", id: "l1" })).toEqual({ productLga: "l1" });
    expect(browseFilter(null)).toEqual({});
  });

  it("blocks only a product known to be elsewhere", () => {
    expect(isOutsideCart(area, { market: "m2" })).toBe(true);
    expect(isOutsideCart(area, { market: "m1" })).toBe(false);
    expect(isOutsideCart(area, {})).toBe(false);
    expect(isOutsideCart(null, { market: "m2" })).toBe(false);
  });

  it("names the place", () => {
    expect(areaLabel(area, "Trade Fair")).toBe("Trade Fair");
    expect(areaLabel({ level: "state", id: "s" })).toBe("your cart's state");
  });
});
