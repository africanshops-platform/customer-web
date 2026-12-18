import { Link } from 'react-router-dom';
import { useCancelEstateViewing, useMyEstateViewings } from 'app/configs/data/server-calls/auth/userapp/a_estates/useViewingRepo';
import { shortDay } from './OpenTimePicker';

const LABEL = { PENDING: 'Requested, waiting for the company', CONFIRMED: 'Confirmed', COMPLETED: 'Visited', CANCELLED: 'Cancelled' };

/** reg-250: the buyer's estate viewings, above their home viewings. */
export default function EstateViewings() {
	const { data, isError } = useMyEstateViewings();
	const cancel = useCancelEstateViewing();
	const viewings = data?.data?.viewings || [];
	const today = new Date().toISOString().slice(0, 10);

	if (isError) return <div className="text-13 mb-12" style={{ color: '#b91c1c' }}>We could not load your estate viewings.</div>;
	if (!viewings.length) return null;

	return (
		<div className="mb-16" data-testid="estate-viewings">
			<div className="text-18 font-extrabold mb-8">Estate viewings</div>
			{viewings.map((v) => {
				const open = (v.status === 'PENDING' || v.status === 'CONFIRMED') && v.date >= today;
				return (
					<div key={v.id} className="mb-12 p-16" style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16 }}>
						<div className="text-16 font-extrabold" style={{ color: '#0f2a4a' }}>{v.estateName}</div>
						<div className="text-14" style={{ color: '#64748b' }}>
							{shortDay(v.date)} · {v.time}{v.tour ? ' · open tour' : ''} · {LABEL[v.status] || v.status}
						</div>
						<div className="flex gap-8 mt-12">
							{v.estateSlug && <Link to={`/realestate/estates/${v.estateSlug}`} className="rounded-full px-16 py-8 text-14 font-bold" style={{ border: '1px solid #cbd5e1', color: '#0f2a4a', textDecoration: 'none' }}>View estate</Link>}
							{open && (
								<button type="button" disabled={cancel.isLoading} onClick={() => cancel.mutate(v.id)} className="rounded-full px-16 py-8 text-14 font-bold" style={{ border: '1px solid #cbd5e1', color: '#64748b' }}>
									Cancel
								</button>
							)}
						</div>
					</div>
				);
			})}
		</div>
	);
}
