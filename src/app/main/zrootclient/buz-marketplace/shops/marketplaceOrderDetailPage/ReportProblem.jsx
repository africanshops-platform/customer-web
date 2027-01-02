import { Panel } from '../../../shared-activity/OrderShell';
import { complaintWindow } from './shared-components/orderTracking';

const HOURS = 24;
export function timeLeft(endsAt, now = Date.now()) {
	const minutes = Math.max(0, Math.floor((new Date(endsAt).getTime() - now) / 60000));
	const h = Math.floor(minutes / 60);
	return h ? `${h} h ${minutes % 60} min` : `${minutes} min`;
}

/** Time left and the report button, for a delivered order. Gated on the ORDER-level flag, which is what the backend checks. */
export default function ReportProblem({ order, onReport }) {
	if (!order.isDelivered) return null;
	const w = complaintWindow(order);
	return (
		<Panel icon="⚠️" title="Problem with what arrived?" tone="warm">
			{w.state === 'closed' ? (
				<p data-testid="complaint-window-closed">The window to report an issue with this order has closed.</p>
			) : (
				<>
					{w.state === 'open' && (
						<div data-testid="complaint-window-open">
							<div className="agd-left"><span>Time left to report a problem</span><b>{timeLeft(w.endsAt)}</b></div>
							<div className="agd-bar"><i style={{ width: `${Math.min(100, ((w.endsAt.getTime() - Date.now()) / (HOURS * 3600000)) * 100)}%` }} /></div>
						</div>
					)}
					<div className="agd-acts"><button type="button" className="agd-btn danger" onClick={onReport}>Report an issue</button></div>
					<p className="agd-note">You can add up to 4 photos. The photo taken at delivery goes with your report.</p>
				</>
			)}
		</Panel>
	);
}
