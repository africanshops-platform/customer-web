/**
 * reg-169: the toast store. Plain JS (no React) so it can be called from query callbacks and interceptors and tested as a table.
 * Rules (plan 8 Dec): at most 3 shown, the rest queue; the same message of the same kind collapses into one with a count; a loading toast
 * is turned into success or error by id (one toast for "Saving... then Saved").
 */
export const MAX_VISIBLE = 3;
export const DEFAULT_MS = { success: 4000, info: 5000, warning: 6000, error: 7000, loading: 0 };

let seq = 0;
let state = { visible: [], queue: [] };
const listeners = new Set();

const emit = () => listeners.forEach((l) => l());
export const subscribe = (l) => {
	listeners.add(l);

	return () => listeners.delete(l);
};
export const getState = () => state;
export const resetForTests = () => {
	seq = 0;
	state = { visible: [], queue: [] };
	listeners.clear();
};

const fill = (s) => {
	const visible = [...s.visible];
	const queue = [...s.queue];
	while (visible.length < MAX_VISIBLE && queue.length) visible.push(queue.shift());

	return { visible, queue };
};

/** Adds a toast; returns its id. `id` given and already live: the live one is replaced in place (react-toastify's toastId). */
export function addToast(input) {
	const type = input.type || 'info';
	const id = input.id ?? `t${(seq += 1)}`;
	const t = {
		id,
		type,
		title: input.title,
		hint: input.hint || '',
		action: input.action || null,
		position: input.position || 'top-center',
		duration: input.duration ?? DEFAULT_MS[type],
		count: 1,
		stamp: Date.now()
	};
	const all = [...state.visible, ...state.queue];
	const same = all.find((x) => x.id === id || (x.type === t.type && x.title === t.title && x.hint === t.hint && x.type !== 'loading'));
	if (same) {
		const bump = (x) => (x === same ? { ...t, id: same.id, count: x.id === id && x.title !== t.title ? 1 : x.count + 1 } : x);
		state = { visible: state.visible.map(bump), queue: state.queue.map(bump) };
		emit();

		return same.id;
	}
	state = fill({ visible: state.visible, queue: [...state.queue, t] });
	emit();

	return id;
}

/** Turns an existing toast (usually loading) into another state. */
export function updateToast(id, patch) {
	const up = (x) => (x.id === id ? { ...x, ...patch, duration: patch.duration ?? DEFAULT_MS[patch.type ?? x.type], count: 1, stamp: Date.now() } : x);
	state = { visible: state.visible.map(up), queue: state.queue.map(up) };
	emit();
}

export function dismissToast(id) {
	if (id == null) state = { visible: [], queue: [] };
	else state = fill({ visible: state.visible.filter((x) => x.id !== id), queue: state.queue.filter((x) => x.id !== id) });
	emit();
}

export const isActive = (id) => [...state.visible, ...state.queue].some((x) => x.id === id);
