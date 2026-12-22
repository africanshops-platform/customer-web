import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "react-query";
import { MemoryRouter } from "react-router-dom";
import BrowseBanner from "../BrowseBanner";
import OutsideCartNotice from "../OutsideCartNotice";

jest.mock("app/configs/data/client/RepositoryAuthClient", () => ({
  clearCommodityCartApi: jest.fn(),
}));
jest.mock("app/shared-components/toast", () => ({ toast: { error: jest.fn() } }));

const show = (ui) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );

const browse = {
  area: { level: "market", id: "m1" },
  name: "Trade Fair",
  showAll: false,
  showAllMarkets: jest.fn(),
};

describe("same-market browsing screens (reg-358)", () => {
  it("says which market is shown and offers the way out", () => {
    show(<BrowseBanner browse={browse} />);
    expect(screen.getByText("Showing Trade Fair only")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Show all markets"));
    expect(browse.showAllMarkets).toHaveBeenCalled();
  });

  it("shows nothing when the cart sets no area", () => {
    const { container } = show(<BrowseBanner browse={{ area: null }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("disables adding an item from another market and says why", () => {
    show(<OutsideCartNotice level="market" name="Trade Fair" />);
    expect(screen.getByRole("button", { name: "Add to Cart" })).toBeDisabled();
    expect(screen.getByText(/sold in another market/)).toBeInTheDocument();
  });
});
