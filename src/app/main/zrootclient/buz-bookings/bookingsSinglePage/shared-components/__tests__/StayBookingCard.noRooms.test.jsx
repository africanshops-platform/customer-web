import { render, screen } from "@testing-library/react";
import StayBookingCard from "../StayBookingCard";

jest.mock("react-router", () => ({ useNavigate: () => jest.fn() }));
jest.mock("app/store/hooks", () => ({ useAppSelector: () => ({}) }));
jest.mock("src/app/auth/user/store/userSlice", () => ({ selectUser: () => ({}) }));
jest.mock("app/configs/data/server-calls/auth/userapp/a_bookings/use-reservations", () => ({
  useCreateReservationOnRoom: () => ({ mutate: jest.fn(), isLoading: false }),
  useGetReservationsOnRoom: () => ({ data: undefined }),
}));
jest.mock("../../../bookings-components/calender", () => ({ Calender: () => null }));
jest.mock("../../../bookings-components/property-rooms/RoomDetailsModal", () => () => null);
jest.mock("src/app/main/vendors-shop/PosUtils", () => ({ formatCurrency: (n) => String(n) }));

describe("StayBookingCard with no rooms (reg-160)", () => {
  it("says no rooms are available and offers no Reserve button", () => {
    render(<StayBookingCard listing={{ isRentIndividualRoom: true, rooms: [], price: 20000 }} wholeProps={{}} />);
    expect(screen.getByText("No rooms available yet")).toBeTruthy();
    expect(screen.queryByText("Reserve")).toBeNull();
  });
  it("still shows the booking card for a whole-property stay", () => {
    render(<StayBookingCard listing={{ isRentIndividualRoom: false, price: 20000 }} wholeProps={{}} />);
    expect(screen.queryByText("No rooms available yet")).toBeNull();
    expect(screen.getByText("Reserve")).toBeTruthy();
  });
});
