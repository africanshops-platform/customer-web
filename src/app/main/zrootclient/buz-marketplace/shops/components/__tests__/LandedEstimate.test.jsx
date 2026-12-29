import { render, screen } from "@testing-library/react";
import { useQuery } from "react-query";
import LandedEstimate from "../LandedEstimate";

jest.mock("react-query", () => ({ useQuery: jest.fn() }));
jest.mock("app/configs/data/client/clientToApiRoutes", () => ({ getLandedEstimate: jest.fn() }));

const part = (landed) => ({ duty: null, levy: 264, vat: landed && 100, landed, landedLocal: null });

describe("LandedEstimate", () => {
  it("shows nothing inside one country", () => {
    useQuery.mockReturnValue({ data: undefined });
    const { container } = render(<LandedEstimate from="a" to="a" goods={10} freight={5} />);
    expect(container.firstChild).toBeNull();
  });

  it("says which figures the admin has not set, and that nothing is charged", () => {
    useQuery.mockReturnValue({
      data: {
        data: {
          available: true,
          fromCountry: "Nigeria",
          toCountry: "Ghana",
          borderValue: 1000,
          currency: "GHS",
          withCertificate: part(1364),
          withoutCertificate: part(null),
        },
      },
    });
    render(<LandedEstimate from="a" to="b" goods={900} freight={100} />);
    expect(screen.getByText(/Crossing from Nigeria to Ghana/)).toBeInTheDocument();
    expect(screen.getByText(/not part of what you pay here/)).toBeInTheDocument();
    expect(screen.getAllByText("not set yet").length).toBeGreaterThanOrEqual(2);
  });

  it("shows one landed figure where there is no ECOWAS preference, and warns where it is unconfirmed (reg-364)", () => {
    const answer = (originPreference) => ({
      data: {
        data: {
          available: true,
          fromCountry: "Nigeria",
          toCountry: "Cameroon",
          borderValue: 1000,
          currency: "XAF",
          originPreference,
          withCertificate: part(1364),
          withoutCertificate: part(1364),
        },
      },
    });
    useQuery.mockReturnValue(answer("NONE"));
    const { unmount } = render(<LandedEstimate from="a" to="b" goods={900} freight={100} />);
    expect(screen.getByText("Likely landed cost")).toBeInTheDocument();
    expect(screen.queryByText(/certified goods/)).toBeNull();
    unmount();
    useQuery.mockReturnValue(answer("UNCONFIRMED"));
    render(<LandedEstimate from="a" to="b" goods={900} freight={100} />);
    expect(screen.getByText(/has left ECOWAS/)).toBeInTheDocument();
  });

  it("lists whatever charges are on, including a new one (reg-411)", () => {
    const line = (name, amount, amountWithCertificate, certificateWaives = false) => ({ name, amount, amountWithCertificate, certificateWaives });
    useQuery.mockReturnValue({
      data: {
        data: {
          available: true,
          fromCountry: "Nigeria",
          toCountry: "Ghana",
          borderValue: 1000,
          currency: "GHS",
          charges: [line("Import duty", 200, 0, true), line("Port handling fee", 1500, 1500)],
          withCertificate: part(2500),
          withoutCertificate: part(2700),
        },
      },
    });
    render(<LandedEstimate from="a" to="b" goods={900} freight={100} />);
    expect(screen.getByText("Port handling fee")).toBeInTheDocument();
    expect(screen.getByText(/Import duty without/)).toBeInTheDocument();
    expect(screen.queryByText("Community levy")).toBeNull();
  });
});
