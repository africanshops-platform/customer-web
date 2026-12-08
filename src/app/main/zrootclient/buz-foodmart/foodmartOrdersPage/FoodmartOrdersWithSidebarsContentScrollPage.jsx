import { useGetAuthUserSealedFoodOrders, useGetAuthUserFoodOrders } from 'app/configs/data/server-calls/auth/userapp/a_foodmart/useFoodMartsRepo';
import ActivityPage from '../../shared-activity/ActivityPage';
import { foodCard } from '../../shared-activity/models';

/** My food orders. A finished order opens its own order page, as before. */
function FoodmartOrdersWithSidebarsContentScrollPage() {
	const { data, isLoading, isError } = useGetAuthUserFoodOrders();
	const { data: sealed } = useGetAuthUserSealedFoodOrders();
	const cards = [
		...(data?.data?.rcs_orders || []).map((o) => foodCard(o)),
		...(sealed?.data?.rcs_orders || []).map((o) => foodCard(o, true))
	];
	return (
		<ActivityPage kind="food" noun="food order" cards={cards} isLoading={isLoading} isError={isError} browse={{ to: '/foodmarts/listings', label: 'Browse restaurants and spots' }} />
	);
}

export default FoodmartOrdersWithSidebarsContentScrollPage;
