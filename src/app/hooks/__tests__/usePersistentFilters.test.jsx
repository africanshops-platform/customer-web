import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import usePersistentFilters from '../usePersistentFilters';

const DEFAULTS = { q: '', type: '', open: '', sort: 'new' };
const setup = (url = '/foodmarts/listings') => {
	const wrapper = ({ children }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>;

	return renderHook(() => ({ f: usePersistentFilters(DEFAULTS), loc: useLocation() }), { wrapper });
};

describe('usePersistentFilters (reg-183)', () => {
	it('starts from the defaults and reads what the address already holds (a reload)', () => {
		const { result } = setup('/foodmarts/listings?type=SPOT&open=1');
		expect(result.current.f.values).toEqual({ q: '', type: 'SPOT', open: '1', sort: 'new' });
		expect(result.current.f.activeCount).toBe(2);
	});
	it('writes only what differs from the default, and keeps other parameters', () => {
		const { result } = setup('/foodmarts/listings?page=x');
		act(() => result.current.f.setValues({ type: 'CLUB', sort: 'new' }));
		expect(result.current.loc.search).toBe('?page=x&type=CLUB');
	});
	it('an empty value removes its parameter', () => {
		const { result } = setup('/foodmarts/listings?type=CLUB&q=suya');
		act(() => result.current.f.setValues({ type: '' }));
		expect(result.current.loc.search).toBe('?q=suya');
	});
	it('reset clears only these filters', () => {
		const { result } = setup('/foodmarts/listings?type=CLUB&q=suya&keep=1');
		act(() => result.current.f.reset());
		expect(result.current.loc.search).toBe('?keep=1');
		expect(result.current.f.activeCount).toBe(0);
	});
	it('ignores keys it does not own', () => {
		const { result } = setup();
		act(() => result.current.f.setValues({ nope: 'x' }));
		expect(result.current.loc.search).toBe('');
	});
});
