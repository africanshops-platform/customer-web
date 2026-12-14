import { stayHeadlinePrice } from '../stayPrice';

describe('stayHeadlinePrice (reg-222)', () => {
  it('uses the cheapest room, with from, when rooms differ', () => {
    const l = { price: 30000, isRentIndividualRoom: true, rooms: [{ price: 38000 }, { price: 33000 }, { price: 38000 }] };
    expect(stayHeadlinePrice(l)).toEqual({ amount: 33000, from: true });
  });
  it('no from when every room costs the same', () => {
    expect(stayHeadlinePrice({ isRentIndividualRoom: true, rooms: [{ price: 20000 }, { price: 20000 }] })).toEqual({ amount: 20000, from: false });
  });
  it('a whole-property stay, or one with no priced rooms, keeps its own price', () => {
    expect(stayHeadlinePrice({ price: 45000, isRentIndividualRoom: false, rooms: [{ price: 1 }] })).toEqual({ amount: 45000, from: false });
    expect(stayHeadlinePrice({ price: 45000, isRentIndividualRoom: true, rooms: [] })).toEqual({ amount: 45000, from: false });
  });
});
