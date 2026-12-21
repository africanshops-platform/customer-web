import { originToDeliveryLocation } from "../checkoutOrigin";

describe("originToDeliveryLocation", () => {
  it("uses the whole profile origin when it is complete", () => {
    expect(originToDeliveryLocation({ countryorigin: "gh", stateorigin: "ga", lgaorigin: "am", pickUpOrigin: "mk" })).toEqual({
      country: "gh", state: "ga", lga: "am", market: "mk",
    });
  });
  it("returns null without a country, so nothing is pre-filled", () => {
    expect(originToDeliveryLocation({ stateorigin: "ga" })).toBeNull();
    expect(originToDeliveryLocation(null)).toBeNull();
  });
  it("never offers a pickup point or lga without the level above it", () => {
    expect(originToDeliveryLocation({ countryorigin: "gh", lgaorigin: "am", pickUpOrigin: "mk" })).toEqual({ country: "gh", state: "", lga: "", market: "" });
    expect(originToDeliveryLocation({ countryorigin: "gh", stateorigin: "ga", pickUpOrigin: "mk" })).toEqual({ country: "gh", state: "ga", lga: "", market: "" });
  });
});
