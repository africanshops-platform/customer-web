import { apiErrorMessage } from 'src/app/utils/apiErrorMessage';
import { addToast, dismissToast, isActive, updateToast } from './toastStore';

/** Anything a screen hands us (text, an Error, an axios error, a React node) becomes a plain sentence; raw HTTP text never shows. */
export function plainText(content, fallback) {
	if (content == null || content === '') return fallback || '';
	if (typeof content === 'string') return content;
	if (typeof content === 'number') return String(content);
	if (content?.response || content instanceof Error) return apiErrorMessage(content, fallback || 'Something went wrong. Please try again.');
	if (typeof content?.message === 'string') return content.message;

	return fallback || '';
}

function autoCloseMs(v) {
	if (v === false) return 0;

	return typeof v === 'number' ? v : undefined;
}

/** react-toastify's options (autoClose, toastId, position) keep working; ours add hint and action. */
const make = (type) => (content, opts = {}) =>
	addToast({
		type,
		title: plainText(content, type === 'error' ? 'Something went wrong. Please try again.' : ''),
		hint: opts.hint,
		action: opts.action,
		position: opts.position,
		id: opts.toastId,
		duration: autoCloseMs(opts.autoClose)
	});

export const toast = Object.assign(make('info'), {
	success: make('success'),
	error: make('error'),
	info: make('info'),
	warning: make('warning'),
	warn: make('warning'),
	loading: make('loading'),
	dismiss: (id) => dismissToast(id),
	isActive: (id) => isActive(id),
	update: (id, o = {}) => updateToast(id, { type: o.type, title: o.render != null ? plainText(o.render) : undefined, hint: o.hint }),
	/** One toast that shows Saving..., then Saved or the plain error. */
	promise: async (promise, msgs = {}) => {
		const id = addToast({ type: 'loading', title: msgs.loading || 'Working...' });
		try {
			const res = await promise;
			updateToast(id, { type: 'success', title: typeof msgs.success === 'function' ? msgs.success(res) : msgs.success || 'Done' });

			return res;
		} catch (e) {
			updateToast(id, { type: 'error', title: typeof msgs.error === 'function' ? msgs.error(e) : msgs.error || plainText(e, 'Something went wrong. Please try again.') });
			throw e;
		}
	}
});
