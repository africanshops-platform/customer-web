/**
 * Custom confirmation cards for the web, the sibling of the toast and of the phone's confirm(): one call site shape for every screen:
 *   if (await confirm({ title: 'Cancel booking?', message: '...', confirmText: 'Yes, cancel it', tone: 'danger' })) { ... }
 * Resolves true on the confirm button, false on Cancel, Escape or a click outside. A second call while one is open waits its turn.
 * Plain JS (no React) so it can be called from query callbacks.
 */
let state = { current: null, queue: [] };
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

export const subscribe = (l) => {
	listeners.add(l);

	return () => listeners.delete(l);
};
export const getState = () => state;
export const resetForTests = () => {
	state = { current: null, queue: [] };
	listeners.clear();
};

export function confirm(options) {
	return new Promise((resolve) => {
		const item = { ...options, resolve };
		if (state.current) state = { ...state, queue: [...state.queue, item] };
		else state = { ...state, current: item };
		emit();
	});
}

export function answerConfirm(ok) {
	const cur = state.current;
	if (!cur) return;
	cur.resolve(Boolean(ok));
	const [next, ...rest] = state.queue;
	state = { current: next ?? null, queue: rest };
	emit();
}
