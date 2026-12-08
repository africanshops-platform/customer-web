import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { selectIsUserGuest } from 'src/app/auth/user/store/userSlice';
import { useCreateAlert, useDeleteAlert, useMyAlerts } from 'app/configs/data/server-calls/auth/userapp/a_estates/useShortlistRepo';

/** "Follow this estate": the buyer is told in My alerts when the estate adds a home. A guest is sent to sign in. */
export default function FollowEstate({ estateId }) {
	const guest = useSelector(selectIsUserGuest);
	const navigate = useNavigate();
	const mine = (useMyAlerts(!guest).data?.data?.payload || []).find((a) => a.kind === 'ESTATE' && a.estateId === estateId);
	const create = useCreateAlert();
	const remove = useDeleteAlert();
	const busy = create.isLoading || remove.isLoading;

	const click = () => {
		if (guest) navigate('/sign-in');
		else if (mine) remove.mutate(mine.id);
		else create.mutate({ kind: 'ESTATE', estateId });
	};

	return (
		<button
			type="button"
			data-testid="follow-estate"
			aria-pressed={!!mine}
			disabled={busy}
			onClick={click}
			className="rounded-full px-16 py-8 text-14 font-bold"
			style={{ background: mine ? '#fff' : 'rgba(255,255,255,.18)', color: mine ? '#0f2a4a' : '#fff', border: '1px solid #fff', opacity: busy ? 0.6 : 1 }}
		>
			{mine ? '🔔 Following' : '🔔 Follow this estate'}
		</button>
	);
}
