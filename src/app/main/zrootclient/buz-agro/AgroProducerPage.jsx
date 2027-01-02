import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAgroProducer } from 'app/configs/data/server-calls/agro/useAgroMapRepo';
import AgroMap from './AgroMap';
import { emojiOf, isPlaced, MAP, placeLine, readyLine, stepName, weight } from './agroModel';
import { Brand, CardSkeleton, Cover, FollowButton, Steps } from './AgroParts';

function Produce({ item, kind }) {
	const stage = stepName(kind, item.step);

	return (
		<section className="agt-panel">
			<div className="agt-row"><h2>{emojiOf(item)} {item.name}</h2><span className={`agt-tag${item.step === 5 ? ' ok' : ''}`}>{readyLine(item)}</span></div>
			<Steps step={item.step} label={stage} />
			<div className="agt-row"><small>{kind === 'MINE' ? 'Opening' : 'Planted'}</small><small>{stage}</small></div>
			<div className="agt-tiles">
				<div><b>{weight(item.expectedKg) ?? 'Not given yet'}</b><small>{item.step === 5 ? 'in hand' : 'expected'}</small></div>
				<div><b>{stage}</b><small>stage today</small></div>
			</div>
		</section>
	);
}

/** reg-441: one farm or licensed mine. The place shown is the region, unless the farmer chose to show the exact spot. */
export default function AgroProducerPage() {
	const { producerId } = useParams();
	const navigate = useNavigate();
	const { data: p, isLoading, error, refetch } = useAgroProducer(producerId);
	const back = <button type="button" className="agt-back" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(MAP))}>← Map</button>;

	if (!p) {
		const gone = error?.response?.status === 404;
		return (
			<div className="agt">
				<Brand back={back} />
				{isLoading ? <div className="agt-one"><div /><CardSkeleton /><div /></div> : (
					<div className="agt-empty">
						<b>{gone ? 'This farm is not on the map now' : 'This page could not be loaded'}</b>
						<p>{gone ? 'It may have sold what it had, or been taken down by its owner.' : 'Please try again in a moment.'}</p>
						<button type="button" className="agt-go" onClick={() => (gone ? navigate(MAP) : refetch())}>{gone ? 'Back to the map' : 'Try again'}</button>
					</div>
				)}
			</div>
		);
	}
	const mine = p.kind === 'MINE';
	const spot = p.exact ? { id: 'here', name: p.name, lat: p.exact.lat, lng: p.exact.lng } : { ...p.region, id: 'here' };

	return (
		<div className="agt">
			<Brand back={back} />
			<div className="agt-one">
				<aside>
					<section className="agt-panel">
						<small>{mine ? 'Mine' : 'Farm'}</small>
						<h1>{p.name}</h1>
						<p>📍 {placeLine(p)}</p>
						{mine && <p className="agt-tag ok">✓ Licence checked by AfricanShops</p>}
					</section>
					<section className="agt-panel"><h2>How following works</h2><p>Followed farms and mines stay on your Following list, where you can see when they are ready. Nothing is paid, and nobody sees who you follow.</p></section>
				</aside>
				<main>
					<Cover producer={p} className="tall"><span className="l">{mine ? '✓ Licence checked' : stepName(p.kind, p.produce[0]?.step)}</span></Cover>
					{p.produce.map((item) => <Produce key={item.slug} item={item} kind={p.kind} />)}
					{p.description && <section className="agt-panel"><h2>{mine ? 'About the mine' : 'From the farm'}</h2><p className="agt-words">{p.description}</p></section>}
				</main>
				<aside>
					<FollowButton producer={p} big />
					{!mine && <Link className="agt-go wide line" to="/bulk-requests/user/new">Ask for a large quantity</Link>}
					{isPlaced(spot) && (
						<section className="agt-panel agt-mini">
							<AgroMap ready frame="here" regions={[{ ...spot, producers: 1, produce: p.produce }]} selectedId="here" />
							<small>{p.exact ? 'The farmer chose to show this exact place.' : `Shown by region only. ${mine ? 'We never show the exact place of a mine.' : 'The farmer has not shown the exact place.'}`}</small>
						</section>
					)}
				</aside>
			</div>
		</div>
	);
}
