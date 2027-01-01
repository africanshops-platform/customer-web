import { Switch } from '@mui/material';
import { useAllowBuyerPhoto, useAnswerDeliveryProof } from 'app/configs/data/server-calls/auth/userapp/a_marketplace/useDeliveryProof';
import { Panel } from '../../../shared-activity/OrderShell';

const at = (iso) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const nameOf = (p) => p.itemName || 'You and your order';

function Photos({ photos }) {
	return (
		<div className="agd-photos">
			{photos.map((p) => (
				<a key={p.id} href={p.url} target="_blank" rel="noreferrer" aria-label={`Open the photo of ${nameOf(p)}`}>
					<span className="pic">
						<img src={p.url} alt={nameOf(p)} />
						<small>{at(p.takenAt)}</small>
					</span>
					<b>{nameOf(p)}</b>
				</a>
			))}
		</div>
	);
}

/** While the parcel is being handed over and there is a photo to look at. */
export function CheckYourItems({ orderId, proof }) {
	const answer = useAnswerDeliveryProof(orderId);
	const allow = useAllowBuyerPhoto(orderId);
	const who = proof.takenBy === 'HUB' ? 'the hub' : 'your rider';
	const button = (value, label, tone) => (
		<button type="button" className={`agd-btn ${tone}`} aria-pressed={proof.buyerAnswer === value} disabled={answer.isLoading} onClick={() => answer.mutate(value)}>
			{proof.buyerAnswer === value ? '✓ ' : ''}{label}
		</button>
	);

	return (
		<Panel icon="📷" title={proof.takenBy === 'HUB' ? 'The hub is handing you your order' : 'Your rider is at the door'} tone="warm">
			<p>Check your items. These photos were taken by {who}.</p>
			<Photos photos={proof.photos.filter((p) => p.kind === 'ITEM')} />
			<div className="agd-acts">
				{button('GOOD', 'Looks good', 'good')}
				{button('PROBLEM', 'There’s a problem', '')}
			</div>
			{proof.buyerAnswer === 'PROBLEM' && <p className="agd-said bad">Tell {who} now. Keep your delivery code until you are happy with the items.</p>}
			<p className="agd-note">Either way, you have 24 hours after delivery to report a problem.</p>
			<label className="agd-toggle">
				<span>
					<b>Put me in a photo too</b>
					<small>Off unless you turn it on. You don’t need it to get your order.</small>
				</span>
				<Switch checked={proof.buyerPhotoAllowed} disabled={allow.isLoading} onChange={(e) => allow.mutate(e.target.checked)} inputProps={{ 'aria-label': 'Put me in a photo too' }} />
			</label>
		</Panel>
	);
}

/** After delivery. A failed read is said plainly, never hidden. */
export function PhotosAtDelivery({ orderId, proof, failed, onRetry }) {
	const allow = useAllowBuyerPhoto(orderId);
	if (!proof && failed) {
		return (
			<Panel icon="📷" title="Photos at delivery">
				<p>We could not load the photos right now. They are safe.</p>
				<div className="agd-acts"><button type="button" className="agd-btn" onClick={onRetry}>Try again</button></div>
			</Panel>
		);
	}
	if (!proof?.photos.length) return null; // still loading, or none was taken
	return (
		<Panel icon="📷" title="Photos at delivery">
			<p className="agd-note">Taken by {proof.takenBy === 'HUB' ? 'the hub' : 'your rider'}</p>
			<Photos photos={proof.photos} />
			{proof.buyerAnswer && (
				<p className={`agd-said ${proof.buyerAnswer === 'GOOD' ? '' : 'bad'}`}>
					{proof.buyerAnswer === 'GOOD' ? '✓ You said the items looked good at ' : 'You said there was a problem at '}{at(proof.buyerAnsweredAt)}
				</p>
			)}
			<p className="agd-note">Only you, the seller, your rider and our support team can see these. We delete them after 90 days, unless a complaint is still open.</p>
			{proof.photos.some((p) => p.kind === 'WITH_BUYER') && (
				<div className="agd-acts"><button type="button" className="agd-btn" disabled={allow.isLoading} onClick={() => allow.mutate(false)}>Delete the photo with me in it</button></div>
			)}
		</Panel>
	);
}
