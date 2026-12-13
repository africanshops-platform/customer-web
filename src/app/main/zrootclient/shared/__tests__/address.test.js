import { addressLineProblem, addressProblems, composeAddress, parseAddress } from '../address';

describe('delivery address (reg-204)', () => {
	it('joins the fields into one line and reads them back', () => {
		const f = { house: '12', street: 'Demo Street', city: 'Garki, Abuja', landmark: 'opposite the filling station' };
		const line = composeAddress(f);

		expect(line).toBe('12, Demo Street, Garki, Abuja. Landmark: opposite the filling station');
		expect(parseAddress(line)).toEqual(f);
	});

	it('leaves out the landmark when there is none', () => {
		expect(composeAddress({ house: '12', street: 'Demo Street', city: 'Garki' })).toBe('12, Demo Street, Garki');
	});

	it('opens an older one-line address in the fields, number at the front', () => {
		expect(parseAddress('12 Demo Street, Garki, Abuja')).toEqual({ house: '12', street: 'Demo Street', city: 'Garki, Abuja', landmark: '' });
		expect(parseAddress('12 Demo Street, Garki')).toEqual({ house: '12', street: 'Demo Street', city: 'Garki', landmark: '' });
	});

	it('puts a bare place name in the street and asks for the rest', () => {
		expect(parseAddress('Garki')).toEqual({ house: '', street: 'Garki', city: '', landmark: '' });
		expect(addressLineProblem('Garki')).toBe('Add your house or plot number');
		expect(addressLineProblem('')).toBe('Add your house or plot number');
	});

	it('requires a number or Plot/No/Block/Flat for the house, real street and city names', () => {
		expect(addressProblems({ house: 'Garki', street: 'Demo Street', city: 'Abuja' }).house).toBeTruthy();
		expect(addressProblems({ house: 'Plot 7B', street: 'Demo Street', city: 'Abuja' })).toEqual({});
		expect(addressProblems({ house: 'No 4', street: 'Demo Street', city: 'Abuja' })).toEqual({});
		expect(addressProblems({ house: '12', street: 'xxx', city: 'Abuja' }).street).toBeTruthy();
		expect(addressProblems({ house: '12', street: '123', city: 'Abuja' }).street).toBeTruthy();
		expect(addressProblems({ house: '12', street: 'Demo Street', city: 'ab' }).city).toBeTruthy();
		expect(addressProblems({ house: '12', street: 'Demo Street', city: 'Abuja', landmark: 'x'.repeat(81) }).landmark).toBeTruthy();
	});

	it('a good composed line passes', () => {
		expect(addressLineProblem('12, Demo Street, Garki, Abuja. Landmark: near the market')).toBeNull();
		expect(addressLineProblem('12 Demo Street, Garki, Abuja')).toBeNull();
	});
});
