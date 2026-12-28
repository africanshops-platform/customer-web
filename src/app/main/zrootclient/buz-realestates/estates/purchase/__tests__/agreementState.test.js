/* eslint-env jest */
import { agreementStage, moneyIsHeld, sellerSteps } from '../agreementState';

const file = [{ name: 'a.pdf', url: 'u' }];

describe('what the buyer is told', () => {
	it('never says the seller is paid while the money is held', () => {
		const done = { status: 'COMPLETED', sellerPaid: false, totalAmountPaid: 5 };
		expect(sellerSteps(done)[2]).toEqual(['The seller is paid', 'Not yet']);
		expect(moneyIsHeld(done)).toBe(true);
		expect(moneyIsHeld({ status: 'PENDING_PAYMENT_VERIFICATION', totalAmountPaid: 5 })).toBe(false);
	});

	it('shows the agreement at the right time', () => {
		expect(agreementStage({ status: 'DOCUMENTS_APPROVED' })).toBe('preparing');
		expect(agreementStage({ status: 'AGREEMENT_UPLOADED', agreements: file })).toBe('ready');
		expect(agreementStage({ status: 'AGREEMENT_UPLOADED', agreements: file, agreementReplaced: true })).toBe('updated');
		expect(agreementStage({ status: 'PAYMENT_VERIFIED' })).toBeNull();
		expect(sellerSteps({ status: 'AGREEMENT_UPLOADED' })[1][1]).toBe('Being checked');
	});
});
