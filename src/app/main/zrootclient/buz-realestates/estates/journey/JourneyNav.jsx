import { Link } from 'react-router-dom';

const ITEMS = [
	['Viewings', '/realestate/my-inspection-schedules'],
	['Offers', '/realestate/my-offers'],
	['Purchases', '/realestate/my-purchases'],
	['Saved homes', '/realestate/saved-homes'],
	['Messages', '/realestate/messages'],
	['Plan a payment', '/realestate/plan-a-payment'],
	['Purchase', null]
];

/** The "My journey" list on the left of the viewings, offers and purchase screens (drawings 9, 10, 11). `active` is the label of the screen the buyer is on. */
export default function JourneyNav({ active }) {
	return (
		<div data-testid="purchase-nav">
			<div className="text-22 font-extrabold mb-8">My journey</div>
			{ITEMS.filter(([label, to]) => to || label === active).map(([label, to]) =>
				label === active ? (
					<div key={label} className="block rounded-xl px-12 py-10 mb-4 text-15 font-extrabold" style={{ color: '#fff', background: '#0f2a4a' }}>
						{label}
					</div>
				) : (
					<Link key={label} to={to} className="block rounded-xl px-12 py-10 mb-4 text-15 font-semibold" style={{ color: '#0f2a4a', background: '#fff', textDecoration: 'none' }}>
						{label}
					</Link>
				)
			)}
		</div>
	);
}
