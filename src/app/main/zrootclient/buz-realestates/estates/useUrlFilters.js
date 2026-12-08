import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Filters kept in the address (?stage=PRESALE&q=palm), so a reload, a shared link and Back keep them.
 * `names` are the text parameters; `set({ stage: 'PRESALE', q: '' })` changes several at once (an empty value removes the parameter)
 * and replaces the history entry, so Back does not step through every keystroke. Other parameters in the address are left alone.
 */
export default function useUrlFilters(names) {
	const [params, setParams] = useSearchParams();
	const key = names.join(',');
	const values = useMemo(() => Object.fromEntries(names.map((n) => [n, params.get(n) || ''])), [params, key]);
	const set = useCallback(
		(patch) =>
			setParams(
				(prev) => {
					const next = new URLSearchParams(prev);
					Object.entries(patch).forEach(([name, value]) => (value ? next.set(name, String(value)) : next.delete(name)));
					return next;
				},
				{ replace: true }
			),
		[setParams]
	);
	return [values, set];
}
