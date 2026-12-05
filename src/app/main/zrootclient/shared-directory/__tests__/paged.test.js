import { nextPage } from '../paged';

const page = (p, limit, total) => ({ data: { pagination: { page: p, limit, total } } });

describe('nextPage', () => {
	it('moves on until the last page', () => {
		expect(nextPage(page(1, 24, 50))).toBe(2);
		expect(nextPage(page(3, 24, 50))).toBeUndefined();
		expect(nextPage(page(1, 24, 24))).toBeUndefined();
	});

	it('stops when the server does not page, so the first page is never repeated', () => {
		expect(nextPage({ data: { total: 123, shops: [] } })).toBeUndefined();
	});
});
