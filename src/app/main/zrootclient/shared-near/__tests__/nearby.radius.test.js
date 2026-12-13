import { radiusFromBox, parseNominatimResults } from "../nearby";

describe("radiusFromBox", () => {
	it("searches wider for a city than for a street", () => {
		expect(radiusFromBox(["8.97", "9.17", "7.40", "7.60"])).toBe(25);
		expect(radiusFromBox(["9.0700", "9.0710", "7.4700", "7.4710"])).toBe(5);
	});
	it("falls back to 5 km when the box is missing or bad", () => {
		expect(radiusFromBox(undefined)).toBe(5);
		expect(radiusFromBox(["a", "b", "c", "d"])).toBe(5);
	});
	it("carries the radius on each parsed place", () => {
		const out = parseNominatimResults([{ lat: "9", lon: "7", display_name: "Abuja, FCT", boundingbox: ["8.7", "9.3", "7.1", "7.9"] }]);
		expect(out[0].radiusKm).toBe(50);
	});
});
