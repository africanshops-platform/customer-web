import { render } from "@testing-library/react";
import { MapTiles } from "../defaultMap";

const mockContainer = document.createElement("div");
jest.mock("react-leaflet", () => ({
	TileLayer: () => null,
	useMap: () => mockMap
}));
const mockMap = { getContainer: () => mockContainer };

it("focuses the map without scrolling the page, so the first press on a pin lands", () => {
	const focus = jest.spyOn(HTMLElement.prototype, "focus");
	render(<MapTiles />);
	mockContainer.focus();
	expect(focus).toHaveBeenCalledWith({ preventScroll: true });
	focus.mockRestore();
});
