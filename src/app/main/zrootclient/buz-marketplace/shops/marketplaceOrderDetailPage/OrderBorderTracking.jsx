import { Panel } from '../../../shared-activity/OrderShell';

/**
 * reg-350 (ECOWAS cross-border demo): where a cross-border order is on its way, post by post. Read only. The server sends the corridor only for an
 * order going to another country (nothing for a domestic one), and never says which admin cleared a post. Drawing: docs/ui-ux/drawings/border-posts-v1.html.
 */
const when = (iso) => {
	const d = iso ? new Date(iso) : null;
	return d && !Number.isNaN(d.getTime())
		? d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
		: '';
};

const dotBackground = (done, isNext) => {
	if (done) return '#1f9d55';
	return isNext ? '#ff8a00' : '#efe8da';
};

export default function OrderBorderTracking({ order }) {
	const steps = Array.isArray(order?.borderCrossing) ? order.borderCrossing : [];
	if (!steps.length) return null;
	const next = steps.find((s) => s.status === 'PENDING');

	return (
		<Panel icon="🌍" title="Where your order is">
			<div data-testid="border-tracking">
				{steps.map((s, i) => {
					const done = s.status === 'CLEARED';
					const isNext = !!next && s.index === next.index;
					return (
						<div
							key={s.index}
							data-testid={`border-step-${s.index}`}
							style={{ display: 'flex', gap: 10, alignItems: 'flex-start', paddingBottom: i === steps.length - 1 ? 0 : 12 }}
						>
							<span
								aria-hidden
								style={{
									flex: 'none',
									width: 22,
									height: 22,
									borderRadius: '50%',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									fontSize: 12,
									fontWeight: 700,
									background: dotBackground(done, isNext),
									color: done || isNext ? '#fff' : '#6b6358'
								}}
							>
								{done ? '\u2713' : s.index + 1}
							</span>
							<div>
								<div style={{ fontWeight: 600, color: done ? '#1f9d55' : 'inherit' }}>{s.post}</div>
								{done && <small style={{ color: '#6b6358' }}>Cleared {when(s.clearedAt)}</small>}
								{isNext && <small style={{ color: '#6b6358' }}>On its way here</small>}
							</div>
						</div>
					);
				})}
			</div>
		</Panel>
	);
}
