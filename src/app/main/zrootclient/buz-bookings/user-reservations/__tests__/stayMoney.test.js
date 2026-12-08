import { stayMoney } from '../stayMoney';

describe('stayMoney (reg-162)', () => {
  it('splits what was charged: price, VAT, one Transaction fee, total paid', () => {
    expect(stayMoney({ totalPrice: 66000, paymentResult: { amount: 7213706 } })).toEqual({ price: 66000, vat: 4950, fee: 1187.06, total: 72137.06, hasCharged: true });
  });
  it('with no fee charged, total is price + VAT and there is no fee line', () => {
    expect(stayMoney({ totalPrice: 66000, paymentResult: { amount: 7095000 } })).toMatchObject({ fee: 0, total: 70950 });
  });
  it('before payment or without the charged amount it falls back to price + VAT', () => {
    expect(stayMoney({ totalPrice: 66000 })).toEqual({ price: 66000, vat: 4950, fee: 0, total: 70950, hasCharged: false });
  });
  it('never reads taxPrice', () => {
    expect(stayMoney({ totalPrice: 66000, taxPrice: 49.5 }).vat).toBe(4950);
  });
});
