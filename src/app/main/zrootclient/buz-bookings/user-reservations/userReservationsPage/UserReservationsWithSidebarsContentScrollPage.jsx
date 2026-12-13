import {
	useRequestRefundForUserCancelledReservation,
	useUserCancelledTrips,
	useUserSealedTrips,
	useUserTrips
} from 'app/configs/data/server-calls/auth/userapp/a_bookings/use-reservations';
import ActivityPage from '../../../shared-activity/ActivityPage';
import { cancelledStayCard, sealedStayCard, sealedStayDetail, stayCard } from '../../../shared-activity/models';
import { confirm } from "app/shared-components/confirm";

/** My stays. */
function UserReservationsWithSidebarsContentScrollPage() {
	const { data, isLoading, isError } = useUserTrips();
	const { data: sealed } = useUserSealedTrips();
	const { data: cancelled } = useUserCancelledTrips();
	const refund = useRequestRefundForUserCancelledReservation();
	const requestRefund = async (id) => {
		const ok = await confirm({
			title: 'Request a refund?',
			message: 'Are you sure you want to request a refund for this reservation?',
			confirmText: 'Yes, request',
			tone: 'warning'
		});
		if (ok) refund.mutate(id);
	};
	const cards = [
		...(data?.data?.myreservations || []).map(stayCard),
		...(sealed?.data?.sealedreservations || []).map(sealedStayCard),
		...(cancelled?.data?.myreservations || []).map(cancelledStayCard)
	];
	return (
		<ActivityPage
			kind="stays"
			noun="stay"
			cards={cards}
			isLoading={isLoading}
			isError={isError}
			sealedDetail={sealedStayDetail}
			onRefund={requestRefund}
			refunding={refund.isLoading}
			browse={{ to: '/bookings/listings', label: 'Find a place to stay' }}
		/>
	);
}

export default UserReservationsWithSidebarsContentScrollPage;
