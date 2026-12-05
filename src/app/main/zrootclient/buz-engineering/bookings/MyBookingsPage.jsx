import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from 'app/store/hooks';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import { useGetMyServiceBookings, useGetMySealedServiceBookings } from 'app/configs/data/server-calls/engineering/useServiceBookingRepo';
import { useGetMyRegisteredMachines } from 'app/configs/data/server-calls/engineering/useMyMachinesRepo';
import useGetEngineeringShops from 'app/configs/data/server-calls/engineering/useEngineeringShopsRepo';
import ActivityPage from '../../shared-activity/ActivityPage';
import { repairCard, sealedRepairDetail } from '../../shared-activity/models';

const byId = (list) => Object.fromEntries((list ?? []).map((x) => [x.id, x]));

/** My repair jobs. Finished, settled jobs come from the sealed history and open in the slide-out panel. */
function MyBookingsPage() {
	const navigate = useNavigate();
	const currentUser = useAppSelector(selectUser);
	const isAuthed = Boolean(currentUser?.name);

	useEffect(() => {
		if (!currentUser?.name) navigate('/sign-in');
	}, [currentUser?.name, navigate]);

	const { data: live, isLoading, isError } = useGetMyServiceBookings(isAuthed);
	const { data: sealed } = useGetMySealedServiceBookings(isAuthed);
	const { data: machinesResp } = useGetMyRegisteredMachines(isAuthed);
	const { data: shopsResp } = useGetEngineeringShops();
	const machines = useMemo(() => byId(machinesResp?.data), [machinesResp]);
	const shops = useMemo(() => byId(shopsResp?.data), [shopsResp]);

	const cards = [...(live?.data ?? []), ...(sealed?.data?.sealedBookings ?? [])].map((b) => repairCard(b, shops[b.shopId], machines[b.machineId]));

	return (
		<ActivityPage
			kind="repairs"
			noun="repair job"
			cards={cards}
			isLoading={isLoading}
			isError={isError}
			sealedDetail={(b) => sealedRepairDetail(b, shops[b.shopId], machines[b.machineId])}
			browse={{ to: '/engineering/find-shops', label: 'Find a repair shop' }}
		/>
	);
}

export default MyBookingsPage;
