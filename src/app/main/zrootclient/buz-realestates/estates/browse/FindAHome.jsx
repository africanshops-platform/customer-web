import { useEffect, useRef, useState } from 'react';
import { Slider } from '@mui/material';
import useSellerCountries from 'app/configs/data/server-calls/countries/useCountries';
import { getDistrictsByLgaId, getLgasByStateId, getStateByCountryId } from 'app/configs/data/client/RepositoryClient';
import { pickRegionCenter } from 'src/app/main/zrootclient/shared-near/regionCenter';
import { naira } from '../estateLabels';

export const MAX_PRICE = 1000000000;
/** The home types a buyer can pick (Land is the listing's category; the others are kinds of building). */
export const HOME_TYPES = [['HOUSE', 'House'], ['APARTMENT', 'Apartment'], ['LAND', 'Land'], ['SHOP_OFFICE', 'Shop or office']];

export const EMPTY_FORM = { keyword: '', propertyUseCase: '', country: '', state: '', lga: '', district: '', priceRange: [0, MAX_PRICE], roomCount: '', sittingroomCount: '', propertyType: '', inEstate: false, locationLabel: '', sort: '' };

/**
 * The filters live in the address (?use=SALE&type=APARTMENT&max=50000000&rooms=2), so a reload, a shared link and Back all keep them.
 * The names are the ones the Discover search already sends.
 */
export const FILTER_PARAMS = { keyword: 'q', propertyUseCase: 'use', country: 'country', state: 'state', lga: 'lga', district: 'district', roomCount: 'rooms', sittingroomCount: 'sitting', propertyType: 'type', sort: 'sort' };

/** The form as address parameters; a field left at its default adds nothing. */
export function formToParams(form) {
	const out = {};
	Object.entries(FILTER_PARAMS).forEach(([field, name]) => {
		if (form[field]) out[name] = String(form[field]);
	});
	if (form.priceRange[0] > 0) out.min = String(form.priceRange[0]);
	if (form.priceRange[1] < MAX_PRICE) out.max = String(form.priceRange[1]);
	if (form.inEstate) out.estate = '1';
	return out;
}

/** The form from the address; anything unknown or out of range falls back to its default. */
export function formFromParams(params) {
	const get = (name) => params.get(name) || '';
	const number = (name) => (Number(get(name)) > 0 ? Number(get(name)) : 0);
	return {
		...EMPTY_FORM,
		keyword: get('q'),
		propertyUseCase: ['SALE', 'RENT'].includes(get('use')) ? get('use') : '',
		country: get('country'),
		state: get('state'),
		lga: get('lga'),
		district: get('district'),
		roomCount: number('rooms') || '',
		sittingroomCount: number('sitting') || '',
		propertyType: HOME_TYPES.some(([v]) => v === get('type')) ? get('type') : '',
		sort: ['price_asc', 'price_desc'].includes(get('sort')) ? get('sort') : '',
		priceRange: [Math.min(number('min'), MAX_PRICE), number('max') > 0 ? Math.min(number('max'), MAX_PRICE) : MAX_PRICE],
		inEstate: get('estate') === '1'
	};
}

const field = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 12px', width: '100%', fontSize: 14 };
const heading = { fontSize: 11, letterSpacing: '.06em', color: '#64748b', fontWeight: 700, margin: '16px 0 6px' };
const chip = (on) => ({ background: on ? '#fff7ed' : '#fff', color: on ? '#c2410c' : '#334155', border: `1px solid ${on ? '#fb923c' : '#e2e8f0'}`, borderRadius: 999, padding: '6px 12px', fontSize: 13, fontWeight: 600 });

function Stepper({ label, icon, value, onChange }) {
	const n = Number(value) || 0;
	const btn = { width: 28, height: 28, borderRadius: '50%', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700 };
	return (
		<div className="flex items-center justify-between mt-8">
			<span className="text-14 font-bold" style={{ color: '#0f2a4a' }}>{icon} {label}</span>
			<span className="flex items-center gap-8">
				<button type="button" aria-label={`Fewer ${label}`} style={btn} onClick={() => onChange(n > 1 ? n - 1 : '')}>−</button>
				<span className="text-14 font-bold" style={{ minWidth: 28, textAlign: 'center' }}>{n ? `${n}+` : 'Any'}</span>
				<button type="button" aria-label={`More ${label}`} style={btn} onClick={() => onChange(n + 1)}>＋</button>
			</span>
		</div>
	);
}

function Pick({ label, value, onChange, children, disabled }) {
	return (
		<label className="block mt-8" style={{ ...field, padding: '6px 12px', opacity: disabled ? 0.55 : 1 }}>
			<span className="block" style={{ fontSize: 10, letterSpacing: '.06em', color: '#64748b', fontWeight: 700 }}>{label.toUpperCase()}</span>
			<select aria-label={label} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} className="w-full text-14 font-bold" style={{ background: 'transparent' }}>{children}</select>
		</label>
	);
}

/**
 * Drawing 2's left panel: "Find a home". Controlled by the page (`form`, `setForm`) so the chips above the list can clear one filter at a time.
 * It owns the Country > State > LGA > District lists and reports the chosen region's centre for near-me search.
 */
export default function FindAHome({ form, setForm, onRegionCenter, matches }) {
	const { data: COUNTRIES } = useSellerCountries();
	const [states, setStates] = useState([]);
	const [lgas, setLgas] = useState([]);
	const [districts, setDistricts] = useState([]);
	const set = (patch) => setForm((f) => ({ ...f, ...patch }));
	const regionRef = useRef(onRegionCenter);
	regionRef.current = onRegionCenter;

	useEffect(() => {
		let off = false;
		if (!form.country) setStates([]);
		else getStateByCountryId(form.country).then((r) => !off && setStates(r?.data?.states || [])).catch(() => !off && setStates([]));
		return () => { off = true; };
	}, [form.country]);
	useEffect(() => {
		let off = false;
		if (!form.state) setLgas([]);
		else getLgasByStateId(form.state).then((r) => !off && setLgas(r?.data?.lgas || [])).catch(() => !off && setLgas([]));
		return () => { off = true; };
	}, [form.state]);
	useEffect(() => {
		let off = false;
		if (!form.lga) setDistricts([]);
		else getDistrictsByLgaId(form.lga).then((r) => !off && setDistricts(r?.data?.districts || [])).catch(() => !off && setDistricts([]));
		return () => { off = true; };
	}, [form.lga]);
	// the most specific chosen region that has a centre point recentres a near-me search
	useEffect(() => {
		regionRef.current?.(pickRegionCenter({ district: form.district, lga: form.lga, state: form.state, country: form.country }, { districts, lgas, states, countries: COUNTRIES?.data?.countries || [] }));
	}, [form.district, form.lga, form.state, form.country, districts, lgas, states, COUNTRIES]);
	// the chip above the list names the most specific place chosen, not its id
	useEffect(() => {
		const nameOf = (list, id) => list.find((x) => x.id === id)?.name;
		const label = (form.district && nameOf(districts, form.district)) || (form.lga && nameOf(lgas, form.lga)) || (form.state && nameOf(states, form.state)) || (form.country && nameOf(COUNTRIES?.data?.countries || [], form.country)) || '';
		setForm((f) => (f.locationLabel === label ? f : { ...f, locationLabel: label }));
	}, [form.district, form.lga, form.state, form.country, districts, lgas, states, COUNTRIES, setForm]);

	const options = (list) => list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>);
	const [lo, hi] = form.priceRange;

	return (
		<div className="p-12" data-testid="find-a-home">
			<div className="flex items-center justify-between">
				<div className="text-24 font-extrabold">Find a home</div>
				<button type="button" onClick={() => setForm(EMPTY_FORM)} className="text-13 font-semibold" style={{ color: '#ea580c' }}>↺ Reset</button>
			</div>
			<input style={{ ...field, marginTop: 14 }} value={form.keyword} onChange={(e) => set({ keyword: e.target.value })} placeholder="🔍 Search by name or keyword" aria-label="Search by name or keyword" />

			<div className="flex gap-4 mt-12 p-4 rounded-2xl" style={{ background: '#fff', border: '1px solid #e2e8f0' }}>
				{[['SALE', '🏡 For sale'], ['RENT', '🔑 For rent']].map(([v, text]) => (
					<button key={v} type="button" aria-pressed={form.propertyUseCase === v} onClick={() => set({ propertyUseCase: form.propertyUseCase === v ? '' : v })} className="flex-1 rounded-xl py-8 text-15 font-extrabold" style={{ background: form.propertyUseCase === v ? '#fff7ed' : 'transparent', color: form.propertyUseCase === v ? '#c2410c' : '#475569', boxShadow: form.propertyUseCase === v ? '0 1px 4px #0002' : 'none' }}>{text}</button>
				))}
			</div>

			<div style={heading}>LOCATION</div>
			<Pick label="Country" value={form.country} onChange={(v) => set({ country: v, state: '', lga: '', district: '' })}>
				<option value="">All countries</option>
				{options(COUNTRIES?.data?.countries || [])}
			</Pick>
			<Pick label="State" value={form.state} disabled={!form.country} onChange={(v) => set({ state: v, lga: '', district: '' })}>
				<option value="">All states</option>
				{options(states)}
			</Pick>
			<Pick label="LGA" value={form.lga} disabled={!form.state} onChange={(v) => set({ lga: v, district: '' })}>
				<option value="">All LGAs</option>
				{options(lgas)}
			</Pick>
			<Pick label="District" value={form.district} disabled={!form.lga} onChange={(v) => set({ district: v })}>
				<option value="">All districts</option>
				{options(districts)}
			</Pick>

			<div style={heading}>PRICE</div>
			<Slider size="small" value={form.priceRange} min={0} max={MAX_PRICE} step={1000000} onChange={(_, v) => set({ priceRange: v })} sx={{ color: '#f97316' }} />
			<div className="flex justify-between text-13 font-bold" style={{ color: '#334155' }}>
				<span>{naira(lo)}</span>
				<span>{hi >= MAX_PRICE ? 'No limit' : naira(hi)}</span>
			</div>

			<div style={heading}>SPACE</div>
			<Stepper icon="🛏" label="Rooms" value={form.roomCount} onChange={(v) => set({ roomCount: v })} />
			<Stepper icon="🛋" label="Sitting rooms" value={form.sittingroomCount} onChange={(v) => set({ sittingroomCount: v })} />

			<div style={heading}>HOME TYPE</div>
			<div className="flex flex-wrap gap-8">
				{HOME_TYPES.map(([v, text]) => (
					<button key={v} type="button" aria-pressed={form.propertyType === v} onClick={() => set({ propertyType: form.propertyType === v ? '' : v })} style={chip(form.propertyType === v)}>{text}</button>
				))}
			</div>

			<div style={heading}>ESTATES</div>
			<div className="flex flex-wrap gap-8">
				<button type="button" aria-pressed={form.inEstate} onClick={() => set({ inEstate: !form.inEstate })} style={chip(form.inEstate)}>In an estate</button>
			</div>

			{typeof matches === 'number' && (
				<div className="text-13 mt-16 font-bold" style={{ color: '#0f2a4a' }}>{matches} homes match <span style={{ color: '#64748b', fontWeight: 500 }}>· updates as you choose</span></div>
			)}
		</div>
	);
}
