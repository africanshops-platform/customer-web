import { useGetAuthUserOrders, useGetAuthUserSealedOrders } from 'app/configs/data/server-calls/auth/userapp/a_marketplace/useProductsRepo';
import ActivityPage from '../../../shared-activity/ActivityPage';
import { goodsCard, sealedGoodsCard, sealedGoodsDetail } from '../../../shared-activity/models';

/** My goods orders. */
function MarketplaceOrdersWithSidebarsContentScrollPage() {
	const { data, isLoading, isError } = useGetAuthUserOrders();
	const { data: sealed } = useGetAuthUserSealedOrders();
	const cards = [...(data?.data?.orders || []).map(goodsCard), ...(sealed?.data?.sealedOrders || []).map(sealedGoodsCard)];
	return (
		<ActivityPage kind="goods" noun="order" cards={cards} isLoading={isLoading} isError={isError} sealedDetail={sealedGoodsDetail} browse={{ to: '/marketplace/shop', label: 'Browse the marketplace' }} />
	);
}

export default MarketplaceOrdersWithSidebarsContentScrollPage;
