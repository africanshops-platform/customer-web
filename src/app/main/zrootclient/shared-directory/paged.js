import { useInfiniteQuery } from 'react-query';

export const PAGE = 24;

/** The next page number, or undefined at the end. A server that does not say its page gives only the first. */
export function nextPage(last) {
	const p = last?.data?.pagination;
	return p && p.page * p.limit < p.total ? p.page + 1 : undefined;
}

/** A directory search that loads page by page. New words or filters start again from the first page. */
export function usePagedDirectory(name, api, list, params, options = {}) {
	const query = useInfiniteQuery(['dir-paged', name, params], ({ pageParam = 1 }) => api({ limit: PAGE, ...params, page: pageParam }), {
		getNextPageParam: nextPage,
		keepPreviousData: true,
		...options
	});
	const pages = query.data?.pages || [];
	return { ...query, items: pages.flatMap((r) => r.data?.[list] || []), total: pages[0]?.data?.total };
}
