import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Filters that survive a reload, Back and a shared link (founder rule 9 Dec 2026, reg-183): they live in the address bar.
 * `defaults` names every filter and its empty value, for example { q: '', type: '', open: '' }. Values are strings.
 * `values` is always complete (defaults filled in), `setValues(patch)` writes only what differs from the default (clean links),
 * `reset()` clears just these filters and leaves any other parameter of the page alone. Writes replace the history entry,
 * so Back does not step through every click.
 */
export default function usePersistentFilters(defaults) {
	const [params, setParams] = useSearchParams();
	const keys = useMemo(() => Object.keys(defaults), [defaults]);

	const values = useMemo(() => {
		const v = {};
		keys.forEach((k) => {
			v[k] = params.get(k) ?? defaults[k];
		});

		return v;
	}, [params, keys, defaults]);

	const setValues = useCallback(
		(patch) => {
			setParams(
				(prev) => {
					const next = new URLSearchParams(prev);
					Object.entries(patch).forEach(([k, val]) => {
						if (!keys.includes(k)) return;
						const text = val === null || val === undefined || val === false ? '' : String(val);
						if (text === '' || text === defaults[k]) next.delete(k);
						else next.set(k, text);
					});

					return next;
				},
				{ replace: true }
			);
		},
		[setParams, keys, defaults]
	);

	const reset = useCallback(() => {
		setParams(
			(prev) => {
				const next = new URLSearchParams(prev);
				keys.forEach((k) => next.delete(k));

				return next;
			},
			{ replace: true }
		);
	}, [setParams, keys]);

	const activeCount = keys.filter((k) => values[k] !== defaults[k]).length;

	return { values, setValues, reset, activeCount };
}
