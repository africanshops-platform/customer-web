import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'app/shared-components/toast';
import { setSessionRedirectUrl } from '@fuse/core/FuseAuthorization/sessionRedirectUrl';
import { selectUser, selectIsUserGuest } from 'src/app/auth/user/store/userSlice';
import { getFixedPriceQuoteApi, useGetFixedPriceQuote } from 'app/configs/data/server-calls/auth/userapp/a_estates/usePropertyAcquisitionRepo';
import SaveHeart from '../SaveHeart';
import { naira, companyLink } from '../estateLabels';
import OfferPanel from './OfferPanel';
import ViewingPanel from './ViewingPanel';

const action = (primary) => ({
	background: primary ? 'linear-gradient(135deg,#fb923c,#ea580c)' : '#fff',
	color: primary ? '#fff' : '#0f2a4a',
	border: primary ? 0 : '1px solid #e2e8f0',
	borderRadius: 999,
	padding: '11px 16px',
	fontWeight: 800,
	width: '100%',
	marginTop: 8
});

/**
 * The price box of drawing screens 6 and 7 (under the map). A negotiable home offers a viewing, an offer and chat;
 * a fixed-price home shows what the buyer pays and offers inspection and payment, never an offer button.
 */
export default function PricePanel({ listing, company, onChat }) {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const user = useSelector(selectUser);
	const guest = useSelector(selectIsUserGuest);
	const fixed = listing.priceMode === 'FIXED';
	const [panel, setPanel] = useState(null); // 'viewing' | 'offer'
	const quote = useGetFixedPriceQuote(listing.id, fixed && !guest)?.data?.data;

	/** Signed-in buyers go on; guests sign in first and come back to this home. */
	const gated = (fn) => () => {
		if (guest) {
			setSessionRedirectUrl(pathname);
			navigate('/sign-in');
		} else {
			fn();
		}
	};

	// the server states the figures and refuses if another buyer already holds the home
	const pay = async () => {
		try {
			await getFixedPriceQuoteApi(listing.id); // refused here if another buyer already holds the home
			navigate(`/realestate/property-acquisition/${listing.id}?direct=1`);
		} catch (e) {
			toast.error(e?.response?.data?.message || 'Could not load the amount to pay. Please try again.');
		}
	};

	return (
		<div className="mt-12 rounded-xl bg-white p-14 shadow-md" data-testid="price-panel" style={{ flex: 'none' }}>
			<div className="flex items-center justify-between">
				<div className="text-28 font-extrabold" style={{ color: '#0f2a4a' }}>
					{naira(listing.price)}
				</div>
				<SaveHeart propertyId={listing.id} />
			</div>
			<div className="text-13 font-bold" data-testid="price-mode" style={{ color: fixed ? '#0f766e' : '#c2410c' }}>
				{fixed ? 'Fixed price' : 'Price negotiable'}
			</div>
			<button type="button" onClick={gated(() => setPanel('viewing'))} style={action(true)}>
				📅 {fixed ? 'Book an inspection' : 'Book a viewing'}
			</button>
			{fixed ? (
				<button type="button" onClick={gated(pay)} style={action(false)}>
					🏦 Buy this home
				</button>
			) : (
				<button type="button" onClick={gated(() => setPanel('offer'))} style={action(false)}>
					🤝 Make an offer
				</button>
			)}
			<button type="button" onClick={onChat} style={action(false)}>
				💬 Chat with the agent
			</button>
			{fixed && quote && (
				<div className="mt-12 text-14" data-testid="what-you-pay">
					<div className="font-bold mb-4">What you pay</div>
					<div className="flex justify-between">
						<span>Price</span>
						<span>{naira(quote.agreedPrice)}</span>
					</div>
					{quote.legalFee > 0 && (
						<div className="flex justify-between">
							<span>Transaction fee</span>
							<span>{naira(quote.legalFee)}</span>
						</div>
					)}
					<div className="flex justify-between font-extrabold mt-4">
						<span>Total</span>
						<span>{naira(quote.totalDue)}</span>
					</div>
				</div>
			)}
			{(listing.serviceChargeYearly > 0 || listing.cautionFee > 0) && (
				<div className="mt-12 text-14" data-testid="other-charges">
					<div className="font-bold mb-4">Other charges to know about</div>
					{listing.serviceChargeYearly > 0 && (
						<div className="flex justify-between">
							<span>Service charge (every year)</span>
							<span>{naira(listing.serviceChargeYearly)}</span>
						</div>
					)}
					{listing.cautionFee > 0 && (
						<div className="flex justify-between">
							<span>Caution fee (refundable deposit)</span>
							<span>{naira(listing.cautionFee)}</span>
						</div>
					)}
					<div className="text-12" style={{ color: '#64748b' }}>
						The price above is the whole price of the home. These are separate and are not part of it.
					</div>
				</div>
			)}
			{company && (
				<div className="mt-12 text-14">
					<b>{company.shopname}</b>
					<div style={{ color: '#64748b' }}>Verified company</div>
					{listing.shop && (
						<Link to={companyLink(company.shopname)} className="text-13 font-bold" style={{ color: '#c2410c', textDecoration: 'none' }}>
							More from this company →
						</Link>
					)}
				</div>
			)}
			<div className="mt-12 text-12" style={{ color: '#475569' }}>
				🛡️ {fixed ? 'Inspect before you pay. ' : ''}Pay only through AfricanShops. Never send money to an individual.
			</div>
			<ViewingPanel open={panel === 'viewing'} onClose={() => setPanel(null)} listing={listing} fixedPrice={fixed} />
			<OfferPanel open={panel === 'offer'} onClose={() => setPanel(null)} listing={listing} />
		</div>
	);
}
