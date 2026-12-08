import { shownAmount } from '../FinanceTransactionsContent';

describe('shownAmount', () => {
  it('a refund shows what came back, not the whole escrow', () => {
    expect(shownAmount({ type: 'ESCROW_REFUND', amount: '70950', fee: '4950' })).toBe(66000);
  });
  it('a refund with no kept VAT shows the full amount', () => {
    expect(shownAmount({ type: 'ESCROW_REFUND', amount: '5000', fee: '0' })).toBe(5000);
  });
  it('other types are untouched', () => {
    expect(shownAmount({ type: 'ESCROW_HOLD', amount: '70950', fee: '4950' })).toBe(70950);
  });
});
