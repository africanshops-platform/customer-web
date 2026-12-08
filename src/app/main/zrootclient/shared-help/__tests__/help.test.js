import { helpUrl, ticketBody } from '../help';

describe('help request', () => {
	it('links the order and the chosen items', () => {
		expect(ticketBody({ type: 'GOODS', id: 'o1', topic: 'missing', itemIds: ['i1'], body: ' gone ' })).toEqual({
			subject: 'Item missing',
			category: 'ORDER_ISSUE',
			body: 'gone',
			related: { type: 'GOODS', id: 'o1', itemIds: ['i1'] }
		});
	});

	it('sends no link for a general request', () => {
		expect(ticketBody({ type: '', id: '', topic: 'payment', itemIds: [], body: 'x' })).not.toHaveProperty('related');
	});

	it('keeps the order in the address', () => {
		expect(helpUrl('FOOD', 'a b')).toBe('/help/new?type=FOOD&id=a%20b');
	});
});
