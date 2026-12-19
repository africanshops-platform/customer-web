import { proofState } from '../proofState';

describe('proofState', () => {
	it('words each state the server can send', () => {
		expect(proofState({ status: 'CONFIRMED' }).label).toBe('Confirmed');
		expect(proofState({ status: 'PENDING' }).label).toMatch(/Waiting/);
		expect(proofState({ status: 'REJECTED' }).label).toMatch(/Not accepted/);
	});

	it('treats an unknown state as waiting, never as confirmed', () => {
		expect(proofState({ status: 'SOMETHING_NEW' }, true).label).toMatch(/Waiting/);
	});

	it('lets a payment with no state of its own follow the purchase', () => {
		expect(proofState({}).label).toMatch(/Waiting/);
		expect(proofState(undefined).label).toMatch(/Waiting/);
		expect(proofState({}, true).label).toBe('Confirmed');
	});

	it('never overrides a state the server did send', () => {
		expect(proofState({ status: 'PENDING' }, true).label).toMatch(/Waiting/);
		expect(proofState({ status: 'REJECTED' }, true).label).toMatch(/Not accepted/);
	});
});
