import { useQuery } from 'react-query';
import { searchMarketsApi } from 'app/configs/data/client/RepositoryClient';
import SearchMap from '../../../../vendors-shop/home/search/SearchMap';
import { Panel } from '../../../shared-activity/OrderShell';
import { shopPins } from '../marketPage/marketQuery';

/**
 * Where a goods order comes from and goes to. Only real points are drawn: the market's pin. The order keeps the delivery
 * address as text with no map point, so it is written below and never guessed or sent to an outside map search.
 */
function OrderRouteMap({ order }) {
	const marketId = order?.orderItems?.find((i) => i.itemMarketOrigin)?.itemMarketOrigin;
	const found = useQuery(['market-info', marketId], () => searchMarketsApi({ market: marketId, limit: 1 }), { enabled: Boolean(marketId) });
	const market = found?.data?.data?.markets?.[0];
	const pins = shopPins(market, []);
	const to = order?.shippingAddress;
	const address = [to?.address, to?.city, to?.country].filter(Boolean).join(', ');
	if (!pins.length && !address) return null;

	return (
		<Panel icon="🗺️" title="Delivery route">
			{pins.length > 0 && (
				<div className="agd-map">
					<SearchMap pins={pins} point={null} />
				</div>
			)}
			{marketId && found?.isSuccess && !pins.length && <p className="agd-note">The market for this order has no map point to show.</p>}
			{market && (
				<p className="agd-leg">
					🏪 From <b>{market.name}</b>
				</p>
			)}
			{address && (
				<p className="agd-leg">
					🏠 To <b>{address}</b>
				</p>
			)}
		</Panel>
	);
}

export default OrderRouteMap;
