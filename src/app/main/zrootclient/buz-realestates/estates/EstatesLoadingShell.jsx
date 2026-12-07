import { PageSkeleton, SectionSkeleton } from 'src/app/shared-components/loading';
import EstatesShell from './EstatesShell';
import EstatesMap from './EstatesMap';

/**
 * The real-estate screens' first moments, drawn in their final layout so nothing jumps: the platform page loader in the
 * content area, a filter-panel skeleton on the left, and the map with its own loading state on the right.
 */
export default function EstatesLoadingShell({ title = 'Opening AfricanShops Homes' }) {
	return (
		<EstatesShell left={<SectionSkeleton variant="cards" rows={4} />} right={<EstatesMap loading items={[]} footer="Areas only for standalone homes." />}>
			<PageSkeleton title={title} body="cards" />
		</EstatesShell>
	);
}
