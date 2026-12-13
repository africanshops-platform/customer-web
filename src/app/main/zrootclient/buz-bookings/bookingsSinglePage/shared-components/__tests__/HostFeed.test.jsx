import { render, screen } from "@testing-library/react";
import HostFeed from "../HostFeed";

let mockFeed;
let mockStatuses;
jest.mock("src/app/aaqueryhooks/feedQueries", () => ({
  useStoreFeed: () => mockFeed,
  useStoreStatuses: () => mockStatuses,
}));

const feedOf = (posts) => ({ isLoading: false, data: { pages: [{ data: { posts } }] } });
const stOf = (statuses) => ({ isLoading: false, data: { data: { statuses } } });
const post = (i) => ({ id: `p${i}`, text: `Welcome drinks ${i}`, createdAt: new Date().toISOString() });

describe("HostFeed (stay page, left section)", () => {
  it("shows the host's latest three posts and the live status count", () => {
    mockFeed = feedOf([post(1), post(2), post(3), post(4)]);
    mockStatuses = stOf([{ id: "s1" }, { id: "s2" }]);
    render(<HostFeed shopId="shop1" />);
    expect(screen.getByText("From the host")).toBeTruthy();
    expect(screen.getByText("Welcome drinks 1")).toBeTruthy();
    expect(screen.queryByText("Welcome drinks 4")).toBeNull();
    expect(screen.getByText("2 live statuses today")).toBeTruthy();
  });
  it("shows nothing at all when the host has not posted", () => {
    mockFeed = feedOf([]);
    mockStatuses = stOf([]);
    const { container } = render(<HostFeed shopId="shop1" />);
    expect(container.firstChild).toBeNull();
  });
  it("shows nothing without a shop", () => {
    mockFeed = feedOf([post(1)]);
    mockStatuses = stOf([]);
    const { container } = render(<HostFeed shopId={undefined} />);
    expect(container.firstChild).toBeNull();
  });
});
