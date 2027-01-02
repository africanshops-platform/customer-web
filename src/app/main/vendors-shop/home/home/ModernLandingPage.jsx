import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CategoryAndTradehub from 'src/app/main/zrootclient/buz-marketplace/shops/components/CategoryAndTradehub';
import PlatformStatsStrip from 'src/app/shared-components/platform-stats/PlatformStatsStrip';
import BookingsHub from './bookingshub/BookingsHub';
import RestaurantAndSpotsHub from './restaurantclubspotshub/RestaurantAndSpotsHub';
import { searchPlaces } from 'src/app/main/zrootclient/shared-near/nearby';
import useUserLocation from 'src/app/main/zrootclient/shared-near/useUserLocation';
import { SEARCHES, searchTarget } from './searchVerticals';
import './ModernLandingPage.css';

/** The guest home page (reg-102, drawing docs/ui-ux/drawings/customer-home-v2.html, approved by the founder 5 Dec 2026). */

const photo = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?w=${w}&auto=format&fit=crop&q=85`;
const SHOP = photo('1607082348824-0a96f2a4b9da');
const STAY = photo('1566073771259-6a8506099945');
const FOOD = photo('1517248135467-4c7edcad34c4');
const STORE = photo('1441986300917-64674bd600d8');
const ESTATE = photo('1560518883-ce09059eeffa');
const WORK = photo('1486262715619-67b85e0b08d3');
const FARM = '/assets/images/bulk/yellow-maize.jpg';

const HERO = [
	[SHOP, 'Marketplaces', 'Seamless shopping and booking', 'From marketplaces to reservations.', 'Explore now', '/marketplace/shop'],
	[STAY, 'Stays', 'Wake up somewhere good', 'Hotels and apartments listed by their hosts.', 'Book a stay', '/bookings/listings'],
	[FOOD, 'Food', 'Eat tonight', 'Restaurants and kitchens near you.', 'Order food', '/foodmarts/listings'],
	[STORE, 'Shops', 'Straight from the market', 'Sellers in your market, one basket.', 'Shop now', '/marketplace/shop']
];

const PROMOS = [
	[SHOP, 'Marketplace', 'Shop Electronics', 'Browse products from merchants on AfricanShops', 'Shop now', '/marketplace/shop'],
	[photo('1551882547-ff40c63fe5fa'), 'Stays', 'Find Your Next Stay', 'Browse apartments and hotels listed on AfricanShops', 'Book now', '/bookings/listings']
];

const SERVICES = [
	{ tab: 'Marketplace', title: 'African Marketplace', text: 'Discover African products from merchants on AfricanShops', img: SHOP, to: '/marketplace/shop', items: ['Electronics', 'Fashion', 'Home & Living', 'Health & Beauty', 'Sports', 'Books', 'Toys & Games', 'Groceries'] },
	{ tab: 'Hotels', title: 'Hotels & Apartments', text: 'Accommodation for business and leisure', img: STAY, to: '/bookings/listings', items: ['Hotels', 'Apartments'], Hub: BookingsHub },
	{ tab: 'Dining', title: 'Restaurants & Dining', text: "Experience Africa's vibrant culinary scene and nightlife", img: FOOD, to: '/foodmarts/listings', items: ['Restaurants', 'Clubs & spots'], Hub: RestaurantAndSpotsHub },
	{ tab: 'Real Estate', title: 'Real Estate & Investments', text: 'Homes, offices and land', img: ESTATE, to: '/realestate/listings', items: ['Residential', 'Commercial', 'Land'] },
	{ tab: 'Engineering', title: 'Engineering Services', text: 'Find repair shops near you', img: WORK, to: '/engineering/find-shops', items: ['Automobile', 'Generators', 'Diesel & Heavy Equipment'] },
	{ tab: 'AgroTerraYield', title: 'AgroTerraYield', text: 'See what farms across Africa are growing, and when it is ready', img: FARM, to: '/agroterra', items: ['Cash crops', 'Food crops', 'Minerals'] }
];

const STEPS = [
	['You pay', 'Your money is held safely. The seller does not have it yet.'],
	['It is delivered', 'You hand over your delivery code only when the goods arrive.'],
	['You have 24 hours', 'Something wrong with a market order? Report it and the money stays held.'],
	['The seller is paid', 'Only after delivery and the complaint window.']
];

const SOON = [['❤️', 'Healthcare'], ['🎓', 'Education'], ['🚚', 'Logistics'], ['🤝', 'B2B Trading'], ['📈', 'Analytics']];

function Slider({ slides, className }) {
	const [at, setAt] = useState(0);
	useEffect(() => {
		const timer = setTimeout(() => setAt((i) => (i + 1) % slides.length), 5000);
		return () => clearTimeout(timer);
	}, [at, slides.length]);
	const go = (n) => setAt((n + slides.length) % slides.length);
	return (
		<div className={`afh-slider ${className}`}>
			{slides.map(([img, tag, title, text, cta, to], i) => (
				<div
					key={title}
					className={`afh-slide${i === at ? ' on' : ''}`}
					style={{ backgroundImage: `url(${img})` }}
					aria-hidden={i !== at}
				>
					<div className="afh-cap">
						<span>{tag}</span>
						<h3>{title}</h3>
						<p>{text}</p>
						<Link className="afh-btn fill" to={to} tabIndex={i === at ? 0 : -1}>{cta}</Link>
					</div>
				</div>
			))}
			<button type="button" className="afh-nav prev" aria-label="Previous slide" onClick={() => go(at - 1)}>‹</button>
			<button type="button" className="afh-nav next" aria-label="Next slide" onClick={() => go(at + 1)}>›</button>
			<div className="afh-dots">
				{slides.map(([, , title], i) => (
					<button type="button" key={title} aria-label={`Slide ${i + 1}`} className={i === at ? 'on' : ''} onClick={() => go(i)} />
				))}
			</div>
		</div>
	);
}

function Finder() {
	const navigate = useNavigate();
	const gps = useUserLocation(false);
	const [picked, setPicked] = useState(0);
	const [text, setText] = useState('');
	const [where, setWhere] = useState('');
	const [mine, setMine] = useState(null);
	const [note, setNote] = useState('');
	const [busy, setBusy] = useState(false);
	const search = SEARCHES[picked];

	const useMine = async () => {
		setNote('');
		const point = await gps.refresh();
		if (point) {
			setMine({ ...point, label: 'your location' });
			setWhere('My location');
		} else {
			setNote('We could not read your location. Type a town or area instead.');
		}
	};

	const submit = async (e) => {
		e.preventDefault();
		setNote('');
		let place = null;
		if (search.near && mine) {
			place = mine;
		} else if (search.near && where.trim()) {
			setBusy(true);
			try {
				[place = null] = await searchPlaces(where);
			} catch {
				place = null;
			}
			setBusy(false);
			if (!place) {
				setNote(`We could not find "${where.trim()}". Try a town or area, or clear the box.`);
				return;
			}
		}
		navigate(searchTarget(search, text, place));
	};

	return (
		<div className="afh-wrap afh-finder">
			<div className="afh-ftabs">
				{SEARCHES.map((s, i) => (
					<button type="button" key={s.name} className={i === picked ? 'on' : ''} onClick={() => setPicked(i)}>{s.name}</button>
				))}
			</div>
			<form className="afh-search" onSubmit={submit}>
				{search.hint ? (
					<input value={text} onChange={(e) => setText(e.target.value)} placeholder={search.hint} aria-label={search.hint} />
				) : (
					<span>Find repair shops near you</span>
				)}
				{search.near && (
					<div className="afh-where">
						<input
							value={where}
							onChange={(e) => {
								setWhere(e.target.value);
								setMine(null);
							}}
							placeholder="Where? Town or area"
							aria-label="Where"
						/>
						<button type="button" title="Use my location" aria-label="Use my location" onClick={useMine}>📍</button>
					</div>
				)}
				<button type="submit" disabled={busy}>{busy ? 'Finding...' : 'Search'}</button>
			</form>
			{note && <p className="afh-note" role="alert">{note}</p>}
		</div>
	);
}

function ModernLandingPage() {
	const merchantUrl = import.meta.env.VITE_AFSHO_MERCHNATPORTAL_URL;
	const [active, setActive] = useState(0);
	const service = SERVICES[active];
	const { Hub } = service;

	return (
		<div className="afh">
			<div className="afh-blue">
				<div className="afh-wrap afh-hero">
					<div>
						<span className="afh-pill">Discover Africa: its markets, stays and stories</span>
						<h1>
							Where Africa Trades,
							<em>Travels, Eats and Thrives.</em>
						</h1>
						<p>
							Shop the market, book the stay, eat tonight. <b>One place for trade in Africa</b>, starting in Nigeria.
						</p>
						<div className="afh-acts">
							<Link className="afh-btn fill" to="/marketplace/shop">🛍 Start shopping</Link>
							<Link className="afh-btn" to="/about">Learn more</Link>
						</div>
						<PlatformStatsStrip
							keys={['products', 'merchants', 'customers']}
							className="grid grid-cols-3 gap-4 mt-8 p-4 bg-white/10 rounded-2xl border border-white/20"
							valueSx={{ fontSize: '1.75rem', fontWeight: 900, color: '#fde047' }}
							labelSx={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.9)' }}
						/>
					</div>
					<Slider slides={HERO} className="hs" />
				</div>
				<Finder />
			</div>

			<div className="afh-wrap afh-mid">
				<div className="afh-box">
					<h4>Categories</h4>
					<CategoryAndTradehub />
				</div>
				<Slider slides={PROMOS} className="ps" />
				<div className="afh-side">
					{merchantUrl ? (
						<a className="afh-q sell" href={merchantUrl}><s>🏪</s><b>Become a Merchant</b>Start selling today →</a>
					) : (
						<Link className="afh-q sell" to="/contact"><s>🏪</s><b>Become a Merchant</b>Start selling today →</Link>
					)}
					<Link className="afh-q deals" to="/deals"><s>🏷️</s><b>Deals</b>See current offers →</Link>
				</div>
			</div>

			<section className="afh-sec">
				<div className="afh-wrap">
					<h2>Explore Our Services</h2>
					<p className="afh-sub">Everything you need in one powerful ecosystem</p>
					<div className="afh-tabs" role="tablist">
						{SERVICES.map((s, i) => (
							<button type="button" role="tab" aria-selected={i === active} key={s.tab} className={i === active ? 'on' : ''} onClick={() => setActive(i)}>{s.tab}</button>
						))}
					</div>
					<div className="afh-pane">
						<div className="afh-pic" style={{ backgroundImage: `url(${service.img})` }} />
						<div>
							<h3>{service.title}</h3>
							<p>{service.text}</p>
							<div className="afh-chips">
								{service.items.map((item) => (
									<Link key={item} to={service.to}>{item} <b>→</b></Link>
								))}
							</div>
						</div>
					</div>
					{Hub && <div className="afh-hub"><Hub /></div>}
				</div>
			</section>

			<section className="afh-safe">
				<div className="afh-wrap">
					<h2>Your money waits until your order arrives</h2>
					<ol>
						{STEPS.map(([title, text], i) => (
							<li key={title}><i>{i + 1}</i><b>{title}</b><p>{text}</p></li>
						))}
					</ol>
				</div>
			</section>

			<div className="afh-blue afh-story">
				<div className="afh-wrap">
					<span className="afh-pill">Our Story</span>
					<h2>Building Africa&apos;s Digital Future</h2>
					<p>Join us in transforming how Africa does business, travel, and trade</p>
					<div className="afh-vm">
						<div className="vision">
							<h3>Our Vision</h3>
							<p>To become Africa&apos;s leading integrated digital ecosystem, empowering millions of businesses and consumers to thrive in the digital economy. We envision a connected continent where commerce knows no boundaries.</p>
						</div>
						<div className="mission">
							<h3>Our Mission</h3>
							<p>To provide world-class digital infrastructure that enables African businesses to reach global markets, while helping consumers access quality products, services, and experiences across the continent.</p>
						</div>
					</div>
					<h2>🚀 Coming Soon</h2>
					<div className="afh-soon">
						{SOON.map(([icon, name]) => (
							<div key={name}><b>{icon}</b>{name}</div>
						))}
					</div>
					<div className="afh-partner">
						<h2>Ready to Partner With Us?</h2>
						<p>Investors and partners are invited to join our journey</p>
						<div className="afh-acts">
							<Link className="afh-btn fill" to="/contact">🤝 Partner With Us</Link>
							<a className="afh-btn" href="/whitepaper.html">⬇ Whitepaper</a>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

export default ModernLandingPage;
