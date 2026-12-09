import { nightsBetween, stayBreakdown, overlapsTaken } from "../stayBooking";

describe("stay booking card maths", () => {
  test("nights and breakdown with 7.5% VAT", () => {
    expect(nightsBetween("2026-12-11", "2026-12-14")).toBe(3);
    expect(stayBreakdown(38000, "2026-12-11", "2026-12-14")).toEqual({ nights: 3, unitPrice: 38000, stay: 114000, vat: 8550, total: 122550 });
  });
  test("no nights, no price", () => {
    expect(stayBreakdown(38000, "2026-12-11", "2026-12-11")).toMatchObject({ nights: 0, stay: 0, vat: 0, total: 0 });
    expect(stayBreakdown(undefined, null, null).total).toBe(0);
  });
  test("a taken night inside the range blocks it; leaving on a taken day does not", () => {
    const taken = ["2026-12-18", "2026-12-19"];
    expect(overlapsTaken("2026-12-17", "2026-12-20", taken)).toBe(true);
    expect(overlapsTaken("2026-12-16", "2026-12-18", taken)).toBe(false);
    expect(overlapsTaken("2026-12-11", "2026-12-14", taken)).toBe(false);
  });
});
