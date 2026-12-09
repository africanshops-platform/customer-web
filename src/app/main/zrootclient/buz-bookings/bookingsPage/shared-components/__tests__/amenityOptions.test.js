import { toAmenityOptions } from "../FilterList";

describe("toAmenityOptions (reg-198)", () => {
  const raw = [
    { id: "a1", label: "Free Wifi", icon: "wifi", isActive: true },
    { id: "a2", label: "Swiming pool", icon: "pool" },
    { id: "a3", label: "Old", icon: "wifi", isActive: false },
    { label: "No id" },
  ];
  it("keeps active amenities with their real ids and maps icons", () => {
    expect(toAmenityOptions({ data: { amenities: raw } })).toEqual([
      { id: "a1", label: "Free Wifi", icon: "📶" },
      { id: "a2", label: "Swiming pool", icon: "🏊" },
    ]);
  });
  it("unknown icon gets a tick; nothing loaded gives an empty list", () => {
    expect(toAmenityOptions({ amenities: [{ id: "x", label: "X", icon: "zzz" }] })[0].icon).toBe("✔️");
    expect(toAmenityOptions(undefined)).toEqual([]);
  });
});
