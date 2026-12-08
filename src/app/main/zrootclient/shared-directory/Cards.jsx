import { Link } from 'react-router-dom';
import './directory.css';

export function Tile({ to, image, symbol, title, sub, price, badge, note }) {
	return (
		<Link className="afd-card" to={to}>
			<div className="afd-ph" style={image ? { backgroundImage: `url("${image}")` } : undefined}>{image ? '' : symbol}</div>
			<div className="afd-b">
				<h4>{title}</h4>
				<p>{sub}</p>
				{price && <b>{price}</b>}
				{badge && <u>{badge}</u>}
				{note && <small>{note}</small>}
			</div>
		</Link>
	);
}

export const ShopTile = ({ shop }) => (
	<Tile
		to={`/marketplace/store/${shop.id}/view`}
		image={shop.image}
		symbol="🏬"
		title={shop.name}
		sub={shop.about || shop.address || 'Visit this merchant'}
		badge={shop.verified ? '✔ Verified' : ''}
		note={shop.distanceKm != null ? `${shop.distanceKm} km${shop.locationFromMarket ? ' (its market)' : ''}` : ''}
	/>
);

export const MarketTile = ({ market }) => (
	<Tile
		to={`/marketplace/market/${market.id}`}
		symbol="🏪"
		title={market.name}
		sub={market.address}
		note={market.distanceKm != null ? `${market.distanceKm} km` : 'Enter market →'}
	/>
);
