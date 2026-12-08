import { act, render, screen } from '@testing-library/react';
import { toast, ToastHost } from '..';
import { getState, resetForTests, MAX_VISIBLE } from '../toastStore';

beforeEach(() => resetForTests());

describe('toast store and call shape', () => {
	it('keeps react-toastify call shape and shows a plain headline', () => {
		render(<ToastHost />);
		act(() => { toast.success('Saved'); });
		expect(screen.getByRole('status')).toHaveTextContent('Saved');
		expect(screen.getByRole('status')).toHaveTextContent('Done');
	});

	it('errors use role alert and never show raw http text', () => {
		render(<ToastHost />);
		act(() => { toast.error({ response: { status: 500, data: {} } }); });
		const a = screen.getByRole('alert');
		expect(a.textContent).not.toMatch(/status code|500/i);
	});

	it('collapses a repeat of the same message into one with a count', () => {
		act(() => { toast.info('Same'); toast.info('Same'); toast.info('Same'); });
		expect(getState().visible).toHaveLength(1);
		expect(getState().visible[0].count).toBe(3);
	});

	it('shows at most 3 and queues the rest, then shows the next when one is closed', () => {
		act(() => { ['a', 'b', 'c', 'd'].forEach((m) => toast.info(m)); });
		expect(getState().visible).toHaveLength(MAX_VISIBLE);
		expect(getState().queue).toHaveLength(1);
		act(() => { toast.dismiss(getState().visible[0].id); });
		expect(getState().visible.map((t) => t.title)).toContain('d');
	});

	it('promise: loading turns into success in the same toast', async () => {
		let res;
		const p = new Promise((r) => { res = r; });
		let done;
		act(() => { done = toast.promise(p, { loading: 'Saving...', success: 'Saved' }); });
		expect(getState().visible).toHaveLength(1);
		expect(getState().visible[0].type).toBe('loading');
		await act(async () => { res(1); await done; });
		expect(getState().visible).toHaveLength(1);
		expect(getState().visible[0]).toMatchObject({ type: 'success', title: 'Saved' });
	});

	it('autoClose false keeps it until closed; toastId replaces in place', () => {
		act(() => { toast.error('Stay', { autoClose: false, toastId: 'x' }); toast.error('Stay changed', { toastId: 'x' }); });
		expect(getState().visible).toHaveLength(1);
		expect(getState().visible[0].title).toBe('Stay changed');
	});
});
