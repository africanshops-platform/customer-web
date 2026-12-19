import { proofState } from '../proofState';

describe('proofState', () => {
	it('words each state the server can send', () => {
		expect(proofState({ status: 'CONFIRMED' }).label).toBe('Confirmed');
		expect(proofState({ status: 'PENDING' }).label).toMatch(/Waiting/);
		expect(proofState({ status: 'REJECTED' }).label).toMatch(/Not accepted/);
	});

	it('treats a missing or unknown state as waiting, never as confirmed', () => {
		expect(proofState({}).label).toMatch(/Waiting/);
		expect(proofState(undefined).label).toMatch(/Waiting/);
		expect(proofState({ status: 'SOMETHING_NEW' }).label).toMatch(/Waiting/);
	});
});
