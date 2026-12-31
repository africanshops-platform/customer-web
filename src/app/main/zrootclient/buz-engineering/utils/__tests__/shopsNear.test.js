import { shopsNear } from "../shopsNear";

const abuja = { lat: 9.0765, lng: 7.3986 };
const near = { id: "near", latitude: 9.08, longitude: 7.4 };
const far = { id: "far", latitude: "9.25", longitude: "7.4" };
const noPlace = { id: "none", latitude: null, longitude: "" };

describe("shopsNear", () => {
	it("returns every shop when near-me is off", () => {
		expect(shopsNear([far, noPlace], null, 10)).toEqual([far, noPlace]);
		expect(shopsNear(undefined, null, 10)).toEqual([]);
	});

	it("keeps only shops inside the radius and leaves out shops with no location", () => {
		expect(shopsNear([far, near, noPlace], abuja, 10).map((s) => s.id)).toEqual(["near"]);
	});

	it("puts the nearest first with its distance", () => {
		const out = shopsNear([far, near], abuja, 25);
		expect(out.map((s) => s.id)).toEqual(["near", "far"]);
		expect(out[0].distanceKm).toBeLessThan(1);
	});
});
