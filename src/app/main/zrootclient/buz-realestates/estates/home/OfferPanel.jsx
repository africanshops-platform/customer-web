import { useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import { useCreatePropertyOffer, useUploadOfferAttachment } from 'app/configs/data/server-calls/auth/userapp/a_estates/useOffersRepo';
import { naira } from '../estateLabels';
import SidePanel, { chipStyle, fieldStyle, primaryButton } from './SidePanel';

const STEPS = [
	{ label: '−10%', factor: 0.9 },
	{ label: '−4%', factor: 0.96 },
	{ label: '−2%', factor: 0.98 },
	{ label: 'Full price', factor: 1 }
];
const FINANCING = ['Cash', 'Mortgage', 'Installment'];
const WALLET_GATE = 'minimum wallet balance'; // the gateway's financial-engagement gate: offer a way to top up
const readAsDataUrl = (file) =>
	new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result);
		reader.onerror = reject;
		reader.readAsDataURL(file);
	});

/** Drawing screen 8, right panel: an amount (quick steps below the listed price), how they will pay, conditions, optional proof of funds. */
export default function OfferPanel({ open, onClose, listing }) {
	const user = useSelector(selectUser);
	const create = useCreatePropertyOffer();
	const upload = useUploadOfferAttachment();
	const fileRef = useRef(null);
	const [amount, setAmount] = useState('');
	const [financing, setFinancing] = useState('Cash');
	const [phone, setPhone] = useState('');
	const [conditions, setConditions] = useState('');
	const [proof, setProof] = useState(null);
	const [error, setError] = useState('');
	const ready = Number(amount) > 0 && phone.trim().length >= 7;

	const attach = async (file) => {
		if (!file) return;
		const res = await upload.mutateAsync(await readAsDataUrl(file));
		if (res?.data?.url) setProof({ url: res.data.url, name: file.name });
	};

	const submit = () => {
		setError('');
		create.mutate(
			{
				propertyId: listing.id,
				offerAmount: Number(amount),
				buyerName: user?.name,
				buyerEmail: user?.email,
				buyerPhone: phone,
				financingType: financing,
				isPreApproved: false,
				...(conditions ? { specialConditions: conditions } : {}),
				...(proof ? { attachments: [proof] } : {})
			},
			{
				onSuccess: onClose,
				onError: (e) => {
					const m = e?.response?.data?.message;
					setError(Array.isArray(m) ? m.join(' ') : m || 'Could not send the offer.');
				}
			}
		);
	};

	return (
		<SidePanel open={open} onClose={onClose} title="🤝 Make an offer">
			<div className="text-14" style={{ color: '#64748b' }}>
				Listed price {naira(listing.price)}
			</div>
			<input aria-label="Your offer" inputMode="numeric" placeholder="Your offer in naira" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} style={fieldStyle} />
			<div className="flex flex-wrap gap-8 mt-8" data-testid="offer-steps">
				{STEPS.map((s) => (
					<button key={s.label} type="button" onClick={() => setAmount(String(Math.round(listing.price * s.factor)))} style={chipStyle(Number(amount) === Math.round(listing.price * s.factor))}>
						{s.label}
					</button>
				))}
			</div>
			<select aria-label="How will you pay" value={financing} onChange={(e) => setFinancing(e.target.value)} style={fieldStyle}>
				{FINANCING.map((f) => (
					<option key={f}>{f}</option>
				))}
			</select>
			<input aria-label="Contact phone" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
			<textarea aria-label="Conditions" placeholder="Conditions, for example subject to inspection (optional)" value={conditions} onChange={(e) => setConditions(e.target.value)} rows={3} style={fieldStyle} />
			<input ref={fileRef} type="file" accept="image/*,application/pdf" hidden onChange={(e) => attach(e.target.files?.[0])} />
			<button type="button" onClick={() => fileRef.current?.click()} style={{ ...chipStyle(Boolean(proof)), marginTop: 12 }}>
				{proof ? `📎 ${proof.name}` : '📎 Proof of funds (optional)'}
			</button>
			{error && (
				<div className="text-13 mt-12" role="alert" style={{ color: '#b91c1c' }}>
					{error}{' '}
					{error.toLowerCase().includes(WALLET_GATE) && (
						<Link to="/africanshops/finance-v2/fund-account" style={{ color: '#ea580c' }}>
							Top up your wallet
						</Link>
					)}
				</div>
			)}
			<button type="button" disabled={!ready || create.isLoading} onClick={submit} style={primaryButton(!ready || create.isLoading)}>
				{create.isLoading ? 'Sending...' : 'Send offer'}
			</button>
		</SidePanel>
	);
}
