import EmptyState from 'app/shared-components/empty/EmptyState';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog } from '@mui/material';
import { useCreateAlert, useDeleteAlert, useMarkAlertSeen, useMyAlerts, useMyFavorites } from 'app/configs/data/server-calls/auth/userapp/a_estates/useShortlistRepo';
import PageSkeleton from 'app/shared-components/loading/PageSkeleton';
import EstatesShell from '../EstatesShell';
import EstatesMap from '../EstatesMap';
import SaveHeart from '../SaveHeart';
import { naira } from '../estateLabels';
import { ActionButton, fieldStyle } from '../home/SidePanel';
import ClienttErrorPage from '../../../components/ClienttErrorPage';
import JourneyNav from './JourneyNav';

const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16, marginBottom: 12 };
const ghost = { border: '1px solid #cbd5e1', color: '#0f2a4a' };
const DAY = 24 * 3600 * 1000;
const pill = (bg, color, text) => (
	<span key={text} className="text-12 font-extrabold rounded-full px-10 py-4" style={{ background: bg, color }}>
		{text}
	</span>
);

/** The tags of a saved home (drawing 12): New, Price reduced, Fixed price. */
function tagsOf(home) {
	const tags = [];
	if (Date.now() - new Date(home.createdAt).getTime() < 14 * DAY) tags.push(pill('#f97316', '#fff', 'New'));
	if (home.priceWas && home.priceWas > home.price) tags.push(pill('#dcfce7', '#166534', 'Price reduced'));
	if (home.priceMode === 'FIXED') tags.push(pill('#e0f2fe', '#075985', 'Fixed price'));
	return tags;
}

function SavedCard({ fav, n, picked, onPick }) {
	const home = fav.property;
	const image = home.listingImages?.[0]?.url;
	return (
		<div style={card} data-testid="saved-card">
			<div className="flex gap-12">
				<div className="flex items-center justify-center rounded-full text-13 font-bold" style={{ width: 28, height: 28, background: '#0f2a4a', color: '#fff', flex: 'none' }}>{n}</div>
				{image && <img src={image} alt="" style={{ width: 120, height: 88, objectFit: 'cover', borderRadius: 12, flex: 'none' }} />}
				<div className="flex-1 min-w-0">
					<div className="flex flex-wrap gap-6 mb-4">{tagsOf(home)}</div>
					<div className="text-16 font-extrabold" style={{ color: '#0f2a4a' }}>{home.title}</div>
					<div className="text-18 font-extrabold" style={{ color: '#c2410c' }}>
						{naira(home.price)} {home.priceWas > home.price && <span className="text-14 font-semibold" style={{ color: '#94a3b8', textDecoration: 'line-through' }}>{naira(home.priceWas)}</span>}
					</div>
					<div className="text-13" style={{ color: '#64748b' }}>
						🛏 {home.roomCount} · 🛁 {home.bathroomCount}{home.sqmArea ? ` · 📏 ${home.sqmArea} m²` : ''} · {home.propertyUseCase === 'RENT' ? 'For rent' : 'For sale'}
					</div>
				</div>
				<SaveHeart propertyId={home.id} />
			</div>
			<div className="flex flex-wrap items-center gap-8 mt-12">
				<Link to={`/realestate/listings/${home.slug}/view`} className="rounded-full px-16 py-8 text-14 font-bold" style={{ ...ghost, textDecoration: 'none' }}>View home</Link>
				<label className="flex items-center gap-6 text-14 font-bold" style={{ color: '#0f2a4a' }}>
					<input type="checkbox" checked={picked} onChange={() => onPick(home.id)} /> Compare
				</label>
			</div>
		</div>
	);
}

const ROWS = [
	['Price', (h) => naira(h.price)],
	['Bedrooms', (h) => h.roomCount],
	['Bathrooms', (h) => h.bathroomCount],
	['Size', (h) => (h.sqmArea ? `${h.sqmArea} m²` : 'Not given')],
	['For', (h) => (h.propertyUseCase === 'RENT' ? 'Rent' : 'Sale')],
	['Price', (h) => (h.priceMode === 'FIXED' ? 'Fixed' : 'Negotiable')],
	['Installments', (h) => (h.installmentsAllowed ? 'Allowed' : 'Pay in full')]
];

/** Two homes side by side. */
function CompareDialog({ homes, onClose }) {
	return (
		<Dialog open={homes.length === 2} onClose={onClose} maxWidth="md" fullWidth>
			<div className="p-24" data-testid="compare">
				<div className="flex justify-between items-center mb-12">
					<div className="text-22 font-extrabold">Compare two homes</div>
					<button type="button" onClick={onClose} aria-label="Close" className="text-24">×</button>
				</div>
				<table style={{ width: '100%', borderCollapse: 'collapse' }}>
					<thead>
						<tr>
							<th />
							{homes.map((h) => <th key={h.id} className="text-left text-15 p-8">{h.title}</th>)}
						</tr>
					</thead>
					<tbody>
						{ROWS.map(([label, read]) => (
							<tr key={label + read.toString().length} style={{ borderTop: '1px solid #e2e8f0' }}>
								<td className="p-8 text-13 font-bold" style={{ color: '#64748b' }}>{label}</td>
								{homes.map((h) => <td key={h.id} className="p-8 text-14 font-semibold">{read(h)}</td>)}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</Dialog>
	);
}

/** New alert: a saved search that tells the buyer when matching homes appear. */
function AlertForm() {
	const create = useCreateAlert();
	const [f, setF] = useState({ rooms: '', maxPrice: '', useCase: '', text: '' });
	const num = (v) => Number(String(v).replace(/[^\d]/g, '')) || undefined;
	const body = { kind: 'SEARCH', rooms: num(f.rooms), maxPrice: num(f.maxPrice), useCase: f.useCase || undefined, text: f.text.trim() || undefined };
	const any = body.rooms || body.maxPrice || body.useCase || body.text;
	const input = (key, label, extra = {}) => <input aria-label={label} placeholder={label} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} style={{ ...fieldStyle, marginTop: 0, ...extra }} />;

	return (
		<div className="mt-12" data-testid="alert-form">
			<div className="text-14 font-bold mb-8">Alert me about a new search</div>
			<div className="grid gap-8" style={{ gridTemplateColumns: '1fr 1fr' }}>
				{input('rooms', 'At least this many bedrooms')}
				{input('maxPrice', 'Up to this price in naira')}
				<select aria-label="For sale or rent" value={f.useCase} onChange={(e) => setF({ ...f, useCase: e.target.value })} style={{ ...fieldStyle, marginTop: 0 }}>
					<option value="">Sale or rent</option>
					<option value="SALE">For sale</option>
					<option value="RENT">For rent</option>
				</select>
				{input('text', 'A word in the name, for example Enugu')}
			</div>
			<div style={{ width: 200 }}>
				<ActionButton compact pending={create.isLoading} pendingLabel="Saving" disabled={!any} onClick={() => create.mutate(body, { onSuccess: () => setF({ rooms: '', maxPrice: '', useCase: '', text: '' }) })}>
					🔔 Alert me
				</ActionButton>
			</div>
		</div>
	);
}

function AlertsBox() {
	const alerts = useMyAlerts();
	const seen = useMarkAlertSeen();
	const remove = useDeleteAlert();
	const list = alerts.data?.data?.payload || [];

	return (
		<div style={card} data-testid="my-alerts">
			<div className="text-18 font-extrabold">🔔 My alerts</div>
			<div className="text-13 mb-8" style={{ color: '#64748b' }}>We tell you here when a new home fits one of these, or an estate you follow adds a home.</div>
			{alerts.isLoading && <div className="text-14" style={{ color: '#64748b' }}>Loading your alerts</div>}
			{!alerts.isLoading && list.length === 0 && <EmptyState compact variant="bell" title="No alerts yet" text="Save a search below, or follow an estate." />}
			{list.map((a) => (
				<div key={a.id} className="flex flex-wrap items-center gap-8 py-8" style={{ borderTop: '1px solid #f1f5f9' }} data-testid="alert-row">
					<div className="flex-1 min-w-0 text-15 font-bold" style={{ color: '#0f2a4a' }}>{a.label}</div>
					{a.newCount > 0 ? pill('#f97316', '#fff', `${a.newCount} new`) : pill('#e2e8f0', '#64748b', a.kind === 'ESTATE' ? 'Following' : 'Nothing new')}
					{a.newCount > 0 && <button type="button" disabled={seen.isLoading} onClick={() => seen.mutate(a.id)} className="text-13 font-bold" style={{ color: '#0f2a4a' }}>Mark seen</button>}
					<button type="button" disabled={remove.isLoading} onClick={() => remove.mutate(a.id)} className="text-13 font-bold" style={{ color: '#64748b' }}>Remove</button>
				</div>
			))}
			<AlertForm />
		</div>
	);
}

/** Drawing screen 12: the homes the buyer saved, side by side if they like, and the alerts that watch for new ones. */
export default function SavedHomes() {
	const { data, isLoading, isError, refetch } = useMyFavorites();
	const [picked, setPicked] = useState([]);
	const [comparing, setComparing] = useState(false);
	const favs = useMemo(() => (data?.data?.payload || []).filter((f) => f.property), [data]);
	const pickedHomes = favs.map((f) => f.property).filter((h) => picked.includes(h.id));
	const pick = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 2 ? [...p, id] : [p[1], id]));
	const items = favs.map((f) => ({ id: f.id, lat: Number(f.property.latitude), lng: Number(f.property.longitude), name: f.property.title }));

	let body;
	if (isLoading) body = <PageSkeleton title="Loading your saved homes" body="cards" />;
	else if (isError) body = <ClienttErrorPage message="We could not load your saved homes." onRetry={refetch} onBack={() => window.history.back()} />;
	else
		body = (
			<div data-testid="saved-homes">
				<div className="text-24 font-extrabold">Saved homes</div>
				<div className="text-14 mb-12" style={{ color: '#64748b' }}>Compare what you liked, and hear about new matches.</div>
				<AlertsBox />
				<div className="flex items-center justify-between mb-12">
					<div className="text-18 font-extrabold">{favs.length} saved</div>
					<button type="button" disabled={pickedHomes.length !== 2} onClick={() => setComparing(true)} className="rounded-full px-16 py-8 text-14 font-bold" style={{ background: pickedHomes.length === 2 ? '#0f2a4a' : '#e2e8f0', color: pickedHomes.length === 2 ? '#fff' : '#94a3b8' }}>
						⇄ Compare {pickedHomes.length} selected
					</button>
				</div>
				{favs.length === 0 && <EmptyState variant="heart" title="No saved homes yet" text="Tap the heart on a home to keep it here and compare it later." actionLabel="Browse estates" to="/realestate/estates" />}
				{favs.map((f, i) => <SavedCard key={f.id} fav={f} n={i + 1} picked={picked.includes(f.property.id)} onPick={pick} />)}
				<CompareDialog homes={comparing ? pickedHomes : []} onClose={() => setComparing(false)} />
			</div>
		);

	return <EstatesShell left={<JourneyNav active="Saved homes" />} right={<EstatesMap items={items} />}>{body}</EstatesShell>;
}
