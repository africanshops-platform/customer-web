import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import { useGetEstateProperty } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatePropertiesRepo';
import { useGetMerchantPreview } from 'app/configs/data/server-calls/auth/userapp/a_merchants/useMerchantRepo';
import { PageSkeleton } from 'src/app/shared-components/loading';
import useGetUserAppSetting from 'app/configs/data/server-calls/auth/userapp/a_userapp_settings/useAppSettingDomain';
import ServiceStatusLandingPage from '../../../aapp-settings-from-admin/ServiceStatusLandingPage';
import ImageGalleryView from '../../realestateSinglePage/shared-components/ImageGalleryView';
import GlobalChat from '../../realestate-components/GlobalChat';
import EstatesShell from '../EstatesShell';
import EstatesMap from '../EstatesMap';
import PricePanel from './PricePanel';

const SECTIONS = [
	['photos', 'Photos'],
	['facts', 'Key facts'],
	['about', 'About'],
	['how', 'How buying works']
];
const JOURNEY = {
	negotiable: ['Viewing', 'Offer', 'Accepted', 'Documents', 'Payment', 'Yours'],
	fixed: ['Inspect', 'Documents', 'Payment', 'We confirm', 'Yours']
};
const area = (l) => [l.propertyLgaName, l.propertyStateName].filter(Boolean).join(', ');

function Fact({ value, caption }) {
	return (
		<div className="rounded-xl bg-white p-14 text-center shadow-sm">
			<div className="text-28 font-extrabold" style={{ color: '#0f2a4a' }}>
				{value ?? '–'}
			</div>
			<div className="text-12" style={{ color: '#64748b' }}>
				{caption}
			</div>
		</div>
	);
}

/**
 * launch-75: the property page of the approved drawing (customer-estates-v2, screens 6 and 7): "On this home" left,
 * photos, facts, about and how buying works in the centre, the area map with the price box on the right.
 * Standalone homes show their area only (the server already cuts the coordinates).
 */
function HomeContent() {
	const { slug } = useParams();
	const navigate = useNavigate();
	const user = useSelector(selectUser);
	const { data, isLoading, isError } = useGetEstateProperty(slug);
	const listing = data?.data?.propertyListing;
	const company = useGetMerchantPreview(listing?.shop)?.data?.data?.merchant;
	const [allPhotos, setAllPhotos] = useState(false);
	const [chatOpen, setChatOpen] = useState(false);

	if (isLoading) return <PageSkeleton title="Loading this home" body="cards" />;
	if (isError || !listing) {
		return (
			<div className="p-32" data-testid="home-missing">
				<div className="text-20 font-bold">This home is not available</div>
				<button type="button" onClick={() => navigate(-1)} style={{ color: '#ea580c' }}>
					‹ Back
				</button>
			</div>
		);
	}
	const photos = (Array.isArray(listing.listingImages) ? listing.listingImages : []).map((p) => p.url).filter(Boolean);
	const fixed = listing.priceMode === 'FIXED';
	const lat = parseFloat(listing.latitude);
	const lng = parseFloat(listing.longitude);
	const items = Number.isFinite(lat) && Number.isFinite(lng) ? [{ id: listing.id, name: `This home: ${listing.title} (area)`, lat, lng }] : [];

	const left = (
		<div data-testid="home-nav">
			<div className="text-22 font-extrabold mb-8">On this home</div>
			{SECTIONS.map(([id, label]) => (
				<a key={id} href={`#${id}`} className="block rounded-xl px-12 py-10 mb-4 text-15 font-semibold" style={{ color: '#0f2a4a', textDecoration: 'none', background: '#fff' }}>
					{label}
				</a>
			))}
		</div>
	);

	return (
		<EstatesShell
			left={left}
			right={
				<EstatesMap
					items={items}
					title="On this screen"
					footer={
						<>
							<div className="text-12 mt-8" style={{ color: '#64748b' }}>
								Areas only for standalone homes.
							</div>
							<PricePanel listing={listing} company={company} onChat={() => setChatOpen(true)} />
						</>
					}
				/>
			}
		>
			<button type="button" onClick={() => navigate(-1)} className="text-14 font-semibold" style={{ color: '#ea580c' }}>
				← Back to results
			</button>

			<div id="photos" role="button" tabIndex={0} aria-label="Open all photos" onClick={() => setAllPhotos(true)} onKeyDown={(e) => e.key === 'Enter' && setAllPhotos(true)} className="grid gap-8 mt-12 cursor-pointer" style={{ gridTemplateColumns: photos.length > 1 ? '2fr 1fr' : '1fr', borderRadius: 20, overflow: 'hidden' }}>
				<div style={{ minHeight: 320, background: photos[0] ? `center/cover url(${photos[0]})` : 'linear-gradient(135deg,#e2e8f0,#cbd5e1)' }} />
				{photos.length > 1 && (
					<div className="grid gap-8" style={{ gridAutoRows: '1fr' }}>
						{photos.slice(1, 3).map((u) => (
							<div key={u} style={{ background: `center/cover url(${u})` }} />
						))}
					</div>
				)}
			</div>
			{photos.length > 1 && (
				<button type="button" onClick={() => setAllPhotos(true)} className="mt-8 rounded-full px-14 py-6 text-14 font-bold" style={{ background: '#fff', border: '1px solid #e2e8f0' }}>
					▦ All photos ({photos.length})
				</button>
			)}

			<div className="mt-16">
				<span className="rounded-full px-12 py-2 text-12 font-bold" style={{ background: '#dcfce7', color: '#15803d' }}>
					For sale
				</span>
				<h1 className="text-32 font-extrabold mt-8" data-testid="home-title">
					{listing.title}
				</h1>
				<div className="text-15" style={{ color: '#64748b' }}>
					📍 {area(listing) || 'Area shown on the map'} · area only
				</div>
			</div>

			<div id="facts" className="grid gap-12 mt-16" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }}>
				<Fact value={listing.roomCount} caption="bedrooms" />
				<Fact value={listing.bathroomCount} caption="bathrooms" />
				<Fact value={listing.sittingroomCount} caption="sitting rooms" />
				<Fact value={listing.sqmArea} caption="m²" />
			</div>

			<div id="about" className="mt-24">
				<div className="text-20 font-extrabold mb-8">About this home</div>
				<p className="text-15" style={{ color: '#334155' }}>
					{listing.description || 'The company has not added a description yet.'}
				</p>
			</div>

			<div id="how" className="mt-24">
				<div className="text-20 font-extrabold mb-8">How buying works here</div>
				<div className="flex flex-wrap gap-8" data-testid="journey">
					{JOURNEY[fixed ? 'fixed' : 'negotiable'].map((step, i) => (
						<span key={step} className="rounded-full px-14 py-8 text-14 font-bold" style={{ background: i === 0 ? '#0f2a4a' : '#fff', color: i === 0 ? '#fff' : '#334155', border: '1px solid #e2e8f0' }}>
							{i + 1} · {step}
						</span>
					))}
				</div>
			</div>

			<ImageGalleryView open={allPhotos} onClose={() => setAllPhotos(false)} images={listing.listingImages || []} propertyData={{ title: listing.title, shortDescription: listing.description, rating: listing.rating, reviewCount: listing.numReviews }} />
			{user?.id && <GlobalChat isOpen={chatOpen} onToggle={() => setChatOpen((o) => !o)} realtorName={company?.shopname || 'Listing agent'} />}
		</EstatesShell>
	);
}

/** The page behind the admin's real estate on/off switch, like the page it replaces. */
export default function HomePage() {
	const { data, isLoading, isError } = useGetUserAppSetting();
	return <ServiceStatusLandingPage serviceStatus={data?.data?.payload?.realEstateServiceStatus} ActiveComponent={HomeContent} isLoading={isLoading} isError={isError} serviceName="Real Estate" />;
}
