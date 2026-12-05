import { useEffect, useRef } from 'react';

/** Loads the next page as the end of the list comes into view; the button does the same by hand. */
function LoadMore({ query }) {
	const ref = useRef(null);
	const { hasNextPage, isFetchingNextPage, fetchNextPage, isError, items, total } = query;

	useEffect(() => {
		// after a failed load, wait for the button instead of retrying on every scroll
		if (!hasNextPage || isFetchingNextPage || isError || !ref.current || !window.IntersectionObserver) return undefined;
		const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && fetchNextPage(), { rootMargin: '300px' });
		seen.observe(ref.current);
		return () => seen.disconnect();
	}, [hasNextPage, isFetchingNextPage, isError, fetchNextPage]);

	if (!hasNextPage) return null;
	return (
		<div ref={ref} className="afd-more">
			<button type="button" className="afd-load" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
				{isFetchingNextPage ? 'Loading more…' : 'Show more'}
			</button>
			<p>
				Showing {items.length} of {total}
			</p>
		</div>
	);
}

export default LoadMore;
