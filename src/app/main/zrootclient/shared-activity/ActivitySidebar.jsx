import { Link } from 'react-router-dom';
import { useAppSelector } from 'app/store/hooks';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import './activity.css';

export const ACTIVITY = [
	{ kind: 'goods', icon: '🛍️', label: 'Goods', hint: 'Marketplace orders', to: '/marketplace/user/orders', tint: 'linear-gradient(135deg,#fb923c,#ea580c)' },
	{ kind: 'food', icon: '🍲', label: 'Food', hint: 'Meals and spots', to: '/foodmarts/user/food-orders', tint: 'linear-gradient(135deg,#f87171,#dc2626)' },
	{ kind: 'stays', icon: '🏨', label: 'Stays', hint: 'Rooms and homes', to: '/bookings/my-reservations', tint: 'linear-gradient(135deg,#38bdf8,#1d4ed8)' },
	{ kind: 'repairs', icon: '🔧', label: 'Repair jobs', hint: 'Your machines', to: '/engineering/my-bookings', tint: 'linear-gradient(135deg,#34d399,#047857)' }
];

/** The left side of My activity and Get help (reg-091). `stats` and `children` (search) are optional. */
function ActivitySidebar({ kind, stats, children }) {
	const name = String(useAppSelector(selectUser)?.name || '').split(' ')[0];
	return (
		<nav className="aac-bar" aria-label="My activity">
			<div className="aac-banner">
				<small>My activity</small>
				<h3>{name ? `Hello, ${name} 👋` : 'Hello 👋'}</h3>
				{stats && (
					<div className="aac-stats">
						{stats.map((s) => (
							<div key={s.label}>
								<b>{s.value}</b>
								<span>{s.label}</span>
							</div>
						))}
					</div>
				)}
			</div>
			{ACTIVITY.map((a, i) => (
				<Link key={a.kind} to={a.to} className={a.kind === kind ? 'aac-tile on' : 'aac-tile'} aria-current={a.kind === kind ? 'page' : undefined} style={{ animationDelay: `${i * 70}ms` }}>
					<i aria-hidden style={{ background: a.tint }}>{a.icon}</i>
					<span>
						<b>{a.label}</b>
						<small>{a.hint}</small>
					</span>
					<em aria-hidden>→</em>
				</Link>
			))}
			{children}
			<div className="aac-safe">
				<span aria-hidden>🛡️</span>
				<p>
					<b>Pay on AfricanShops.</b> It keeps a record of your order and lets us help if something goes wrong.
				</p>
			</div>
		</nav>
	);
}

export default ActivitySidebar;
