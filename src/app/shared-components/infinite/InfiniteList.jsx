import { useEffect, useRef } from 'react';
import { SectionSkeleton } from 'src/app/shared-components/loading';

/** The page size for every infinite list on the platform (founder rule, 6 Dec 2026). */
export const PAGE_SIZE = 20;

/**
 * Infinite scroll, the platform standard for lists of cards and rows (docs/design-system/infinite-scroll.md).
 * Put it after the items. It watches an invisible marker and asks for the next page of 20 when the marker nears the screen,
 * so the buyer never presses a page button. `scrollRoot` is the scrolling box (the middle column), or null for the window.
 * Pass the react-query v3 useInfiniteQuery result's hasNextPage, isFetchingNextPage and fetchNextPage.
 */
export default function InfiniteList({ hasNextPage, isFetchingNextPage, fetchNextPage, shown, total, scrollRoot = null }) {
	const marker = useRef(null);

	useEffect(() => {
		const el = marker.current;
		if (!el || !hasNextPage) return undefined;
		const watch = new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting && !isFetchingNextPage) fetchNextPage();
			},
			{ root: scrollRoot, rootMargin: '400px' }
		);
		watch.observe(el);
		return () => watch.disconnect();
	}, [hasNextPage, isFetchingNextPage, fetchNextPage, scrollRoot, shown]);

	return (
		<div data-testid="infinite-list-end">
			<div ref={marker} style={{ height: 1 }} />
			{isFetchingNextPage && <SectionSkeleton variant="cards" rows={2} />}
			{!hasNextPage && shown > 0 && (
				<div className="text-center text-13 py-16" style={{ color: '#94a3b8' }}>
					{total ? `You have seen all ${total}` : 'You have seen them all'}
				</div>
			)}
		</div>
	);
}
