import { useEffect, useRef, useState } from 'react';
import { SectionSkeleton } from 'src/app/shared-components/loading';

/** The page size for every infinite list on the platform (founder rule, 6 Dec 2026). */
export const PAGE_SIZE = 20;
/** After this many pages scrolled on their own, the next page waits for a button, so the footer and the filters stay reachable. */
const AUTO_PAGES = 3;

/** The box that scrolls around an element (the middle column on the estates screens), or the window. */
function scrollParentOf(el) {
	for (let p = el?.parentElement; p; p = p.parentElement) {
		if (p.scrollHeight > p.clientHeight + 10 && /(auto|scroll)/.test(getComputedStyle(p).overflowY)) return p;
	}
	return window;
}

/**
 * Infinite scroll, the platform standard for lists of cards and rows (docs/design-system/infinite-scroll.md).
 * Put it after the items. It watches an invisible marker and asks for the next page of 20 when the marker nears the screen,
 * so the buyer never presses a page button. `scrollRoot` is the scrolling box (the middle column), or null for the window.
 * Pass the react-query v3 useInfiniteQuery result's hasNextPage, isFetchingNextPage and fetchNextPage.
 */
export default function InfiniteList({ hasNextPage, isFetchingNextPage, fetchNextPage, shown, total, scrollRoot = null, restoreKey }) {
	const marker = useRef(null);
	const [pagesAuto, setPagesAuto] = useState(0);
	const paused = pagesAuto >= AUTO_PAGES;
	const shownRef = useRef(shown);
	shownRef.current = shown;
	// Back keeps the place: how many were loaded and how far the buyer had scrolled are kept per list (and its filters) for this visit
	const saved = useRef(null);
	if (saved.current === null) {
		try {
			saved.current = restoreKey ? JSON.parse(sessionStorage.getItem(`infinite:${restoreKey}`)) || false : false;
		} catch {
			saved.current = false;
		}
	}

	useEffect(() => {
		if (!restoreKey) return undefined;
		const box = scrollParentOf(marker.current);
		const target = box === window ? document : box;
		const remember = () => sessionStorage.setItem(`infinite:${restoreKey}`, JSON.stringify({ shown: shownRef.current, top: box === window ? window.scrollY : box.scrollTop }));
		target.addEventListener('scroll', remember, { passive: true });
		return () => target.removeEventListener('scroll', remember);
	}, [restoreKey]);

	useEffect(() => {
		const want = saved.current;
		if (!want) return;
		if (hasNextPage && shown < want.shown) {
			if (!isFetchingNextPage) fetchNextPage();
			return;
		}
		saved.current = false;
		const box = scrollParentOf(marker.current);
		requestAnimationFrame(() => box.scrollTo({ top: want.top }));
	}, [shown, hasNextPage, isFetchingNextPage, fetchNextPage]);

	useEffect(() => {
		const el = marker.current;
		if (!el || !hasNextPage || paused) return undefined;
		const watch = new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting && !isFetchingNextPage) {
					setPagesAuto((n) => n + 1);
					fetchNextPage();
				}
			},
			{ root: scrollRoot, rootMargin: '400px' }
		);
		watch.observe(el);
		return () => watch.disconnect();
	}, [hasNextPage, isFetchingNextPage, fetchNextPage, scrollRoot, shown, paused]);

	return (
		<div data-testid="infinite-list-end">
			<div ref={marker} style={{ height: 1 }} />
			{isFetchingNextPage && <SectionSkeleton variant="cards" rows={2} />}
			{hasNextPage && paused && !isFetchingNextPage && (
				<div className="text-center py-16">
					<button type="button" data-testid="load-more" onClick={() => { setPagesAuto(0); fetchNextPage(); }} className="rounded-full px-20 py-10 text-14 font-bold" style={{ background: '#0f2a4a', color: '#fff' }}>
						Show more
					</button>
				</div>
			)}
			{shown > PAGE_SIZE && (
				<div className="text-center pb-8">
					<button type="button" data-testid="back-to-top" onClick={() => scrollParentOf(marker.current).scrollTo({ top: 0, behavior: 'smooth' })} className="text-13 font-bold" style={{ color: '#c2410c' }}>
						↑ Back to top
					</button>
				</div>
			)}
			{!hasNextPage && shown > 0 && (
				<div className="text-center text-13 py-16" style={{ color: '#94a3b8' }}>
					{total ? `You have seen all ${total}` : 'You have seen them all'}
				</div>
			)}
		</div>
	);
}
