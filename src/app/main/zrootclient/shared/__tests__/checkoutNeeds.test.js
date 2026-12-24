import { z } from 'zod';
import { checkoutNeeds } from '../checkoutNeeds';

const schema = z.object({
	name: z.string().min(5),
	phone: z.string().min(5),
	address: z.string().refine((line) => /\d/.test(line)),
	orderStateProvinceDestination: z.string().min(1)
});
const good = { name: 'Ada Obi', phone: '08031234567', address: '12, Demo Street, Garki, Abuja', orderStateProvinceDestination: 'x' };

describe('checkoutNeeds', () => {
	it('is empty when everything is filled', () => expect(checkoutNeeds(schema, good)).toEqual([]));
	it('names a missing house number', () => expect(checkoutNeeds(schema, { ...good, address: 'Demo Street, Garki' })).toEqual(['house or plot number']));
	it('names every empty field', () => {
		expect(checkoutNeeds(schema, {})).toEqual(['full name', 'phone number', 'house or plot number', 'street', 'city or area', 'state']);
	});
});
