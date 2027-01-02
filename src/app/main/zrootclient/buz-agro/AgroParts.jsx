import { Link, useNavigate } from 'react-router-dom';
import { useAppSelector } from 'app/store/hooks';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import { useAgroFollowing, useFollowProducer } from 'app/configs/data/server-calls/agro/useAgroMapRepo';
import { distanceText, emojiOf, MAP, placeLine, readyLine, stepName, weight } from './agroModel';
import './agro.css';

/** Photos we own, for the produce that has one; anything else gets its colour and symbol. */
const PHOTOS = { maize: 'yellow-maize', rice: 'rice', millet: 'millet', 'cowpea-beans': 'brown-beans' };

export function Cover({ producer, className = '', children }) {
	const [first] = producer.produce;
	const own = PHOTOS[first?.slug];
	const src = producer.coverImage || (own && `/assets/images/bulk/${own}.jpg`);
	const plain = producer.kind === 'MINE' ? ' x m' : ' x';

	return (
		<div className={`agt-ph ${className}${src ? '' : plain}`} style={src ? { backgroundImage: `url("${encodeURI(src)}")` } : undefined}>
			{!src && <i aria-hidden>{emojiOf(first)}</i>}
			{children}
		</div>
	);
}

export function Steps({ step, label }) {
	const look = (n) => {
		if (n < step || step === 5) return 'd';
		return n === step ? 'n' : '';
	};

	return (
		<div className="agt-steps" role="img" aria-label={label}>
			{[1, 2, 3, 4, 5].map((n) => (
				<i key={n} className={look(n)} />
			))}
		</div>
	);
}

export function useFollowing() {
	const signedIn = Boolean(useAppSelector(selectUser)?.email);
	const following = useAgroFollowing(signedIn);

	return { signedIn, query: following, ids: following.data?.ids ?? [], items: following.data?.items ?? [] };
}

export function FollowButton({ producer, big }) {
	const navigate = useNavigate();
	const { signedIn, ids } = useFollowing();
	const change = useFollowProducer();
	const on = ids.includes(producer.id);
	const ask = big ? `Follow this ${producer.kind === 'MINE' ? 'mine' : 'farm'}` : 'Follow';

	return (
		<button
			type="button"
			className={`${big ? 'agt-go wide' : 'agt-follow'}${on ? ' on' : ''}`}
			aria-pressed={on}
			aria-label={`${on ? 'Stop following' : 'Follow'} ${producer.name}`}
			onClick={() => (signedIn ? change.mutate({ id: producer.id, follow: !on }) : navigate('/sign-in'))}
		>
			{on ? '✓ Following' : ask}
		</button>
	);
}

export function ProducerCard({ producer, on, onHover }) {
	const [first, ...rest] = producer.produce;
	const far = distanceText(producer.region?.distanceKm);

	return (
		<article className={`agt-card${on ? ' on' : ''}`} data-producer={producer.id} onMouseEnter={onHover}>
			<Link to={`${MAP}/${producer.id}`} className="agt-open">
				<Cover producer={producer}>
					{first && <span className="l">{producer.kind === 'MINE' ? '✓ Licence checked' : stepName(producer.kind, first.step)}</span>}
					{far && <span className="r">{far}</span>}
				</Cover>
				<div className="agt-body">
					<h3>{producer.name}</h3>
					<p>{placeLine(producer)}</p>
					{first && (
						<>
							<div className="agt-what"><b>{emojiOf(first)} {first.name}</b>{rest.length > 0 && <small>and {rest.length} more</small>}</div>
							<Steps step={first.step} label={stepName(producer.kind, first.step)} />
						</>
					)}
				</div>
			</Link>
			<div className="agt-foot">
				<span>{first && [weight(first.expectedKg), readyLine(first)].filter(Boolean).join(' · ')}</span>
				<FollowButton producer={producer} />
			</div>
		</article>
	);
}

export function CardSkeleton() {
	return <div className="agt-card sk" aria-hidden><div className="agt-ph" /><div className="agt-body"><i /><i /><i /></div></div>;
}

export function Brand({ back }) {
	return (
		<header className="agt-bar">
			{back}
			<b>AgroTerraYield</b>
			<span>What Africa is growing, and when it is ready</span>
		</header>
	);
}
