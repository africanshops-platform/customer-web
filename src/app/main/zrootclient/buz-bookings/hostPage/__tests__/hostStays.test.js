import { hostPagePath, hostStaysFilters, onlyHostStays } from "../hostStays";

const id = "a".repeat(24);

describe("host page helpers", () => {
  it("links only for a real shop id", () => {
    expect(hostPagePath(id)).toBe(`/bookings/hosts/${id}/view`);
    expect(hostPagePath("nope")).toBeNull();
    expect(hostPagePath(undefined)).toBeNull();
  });
  it("filters the list by shop", () => {
    expect(hostStaysFilters(id)).toEqual({ shop: id });
  });
  it("drops stays that belong to another host", () => {
    const list = [{ id: 1, shop: id }, { id: 2, shop: "b".repeat(24) }, { id: 3 }];
    expect(onlyHostStays(list, id).map((l) => l.id)).toEqual([1, 3]);
    expect(onlyHostStays(null, id)).toEqual([]);
  });
});
