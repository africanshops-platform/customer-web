import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import Resizer from 'app/utils/Resizer';
import { useAcquisitionQuote, useMyPurchase, useSubmitPaymentProof } from 'app/configs/data/server-calls/auth/userapp/a_estates/usePropertyAcquisitionRepo';
import EstatesShell from '../EstatesShell';
import EstatesMap from '../EstatesMap';
import { naira } from '../estateLabels';
import { fieldStyle, primaryButton } from '../home/SidePanel';

const STEPS = ['Accepted', 'Documents', 'Transfer', 'We confirm', 'Agreements', 'Handover'];
/** Where a purchase stands on the stepper, by its status. No purchase yet = the buyer is at the Transfer step. */
const STEP_OF = {
	PENDING_PAYMENT_VERIFICATION: 3,
	PAYMENT_VERIFIED: 4,
	PENDING_DOCUMENT_REVIEW: 4,
	DOCUMENTS_APPROVED: 4,
	AGREEMENT_PENDING: 4,
	AGREEMENT_UPLOADED: 4,
	COMPLETED: 5
};
const DOC_LABEL = { IDENTITY_DOCUMENT: 'Identity document', PROOF_OF_ADDRESS: 'Proof of address', BANK_STATEMENT: 'Bank statement', ADDITIONAL_DOCUMENT: 'Other document' };
const MAX_FILE_MB = 8;

const card = { background: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, boxShadow: '0 1px 3px rgba(15,42,74,.08)' };
const today = () => new Date().toISOString().slice(0, 10);

/** Images are shrunk before they are sent; a PDF goes as it is. */
const toDataUrl = (file) =>
	file.type.startsWith('image/')
		? new Promise((resolve) => {
				Resizer.imageFileResizer(file, 1600, 1600, 'JPEG', 82, 0, resolve, 'base64');
			})
		: new Promise((resolve, reject) => {
				const reader = new FileReader();
				reader.onload = () => resolve(reader.result);
				reader.onerror = reject;
				reader.readAsDataURL(file);
			});

function Journey({ index }) {
	return (
		<div className="flex my-16" data-testid="purchase-journey">
			{STEPS.map((label, i) => {
				let colour = '#98a2b3';
				if (i < index) colour = '#16a34a';
				else if (i === index) colour = '#ea580c';
				return (
					<div key={label} className="flex-1 text-center text-12 font-extrabold" style={{ color: colour }}>
						<div className="mx-auto mb-4 flex items-center justify-center rounded-full text-white" style={{ width: 26, height: 26, background: colour }}>
							{i < index ? '✓' : i + 1}
						</div>
						{label}
					</div>
				);
			})}
		</div>
	);
}

function FilePick({ label, file, onPick, testId }) {
	const input = useRef(null);
	return (
		<div className="flex items-center justify-between rounded-xl px-12 py-10 mt-8 text-14" style={{ border: file ? '1px solid #86efac' : '1px dashed #cbd5e1', background: file ? '#ecfdf5' : '#fff' }}>
			<span className="truncate">{file ? `✓ ${file.name}` : `📎 ${label}`}</span>
			<button type="button" onClick={() => input.current?.click()} className="font-bold text-13 ml-8" style={{ color: '#ea580c' }}>
				{file ? 'Change' : 'Choose file'}
			</button>
			<input ref={input} type="file" aria-label={label} accept="image/*,application/pdf" hidden data-testid={testId} onChange={(e) => onPick(e.target.files?.[0] || null)} />
		</div>
	);
}

function TransferCard({ quote }) {
	const { account, reference, totalDue } = quote;
	const row = (k, v) => (
		<div className="flex justify-between py-4 text-14">
			<span style={{ color: '#64748b' }}>{k}</span>
			<span className="font-bold">{v}</span>
		</div>
	);
	return (
		<div style={card} data-testid="transfer-card">
			<div className="font-extrabold text-16">🏦 Transfer to the AfricanShops company account</div>
			<div className="text-12 mb-8" style={{ color: '#64748b' }}>
				Pay only to this account. Never send money to an individual.
			</div>
			{account ? (
				<>
					{row('Account name', account.accountName)}
					{row('Bank', account.bankName)}
					{row('Account number', account.accountNumber)}
				</>
			) : (
				<div className="rounded-xl p-12 text-13" style={{ background: '#fff7ed', color: '#9a3412' }}>
					The company account is not set up yet. Please try again shortly or message support before you transfer anything.
				</div>
			)}
			{row('Your reference', reference)}
			{row('Amount', naira(totalDue))}
		</div>
	);
}

/** The forms: the buyer's documents and the proof of the transfer, sent together to create the purchase. */
function PayForm({ quote, offerId, onDocsReady }) {
	const user = useSelector(selectUser);
	const submit = useSubmitPaymentProof();
	const [phone, setPhone] = useState('');
	const [sent, setSent] = useState({ amount: String(quote.totalDue), date: today(), ref: '' });
	const [receipt, setReceipt] = useState(null);
	const [idDoc, setIdDoc] = useState(null);
	const [address, setAddress] = useState(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const files = [receipt, idDoc, address];
	useEffect(() => onDocsReady(Boolean(idDoc && address)), [idDoc, address, onDocsReady]);
	const ready = files.every(Boolean) && phone.trim().length >= 7 && sent.ref.trim() && Number(sent.amount) > 0;

	const send = async () => {
		setError('');
		if (files.some((f) => f.size > MAX_FILE_MB * 1024 * 1024)) {
			setError(`Each file must be under ${MAX_FILE_MB} MB.`);
			return;
		}
		setBusy(true);
		try {
			const [receiptUrl, idUrl, addressUrl] = await Promise.all(files.map(toDataUrl));
			submit.mutate(
				{
					formData: {
						offerId,
						propertyId: quote.propertyId,
						userName: user?.name,
						userPhone: phone,
						depositAmount: Number(sent.amount),
						paymentProof: {
							transactionRef: sent.ref,
							paymentDate: sent.date,
							paymentAmount: Number(sent.amount),
							paymentMethod: 'Bank Transfer',
							paymentProofUrl: receiptUrl,
							bankName: quote.account?.bankName || ''
						},
						userDocuments: [
							{ documentType: 'IDENTITY_DOCUMENT', documentFile: idUrl },
							{ documentType: 'PROOF_OF_ADDRESS', documentFile: addressUrl }
						]
					}
				},
				{ onSettled: () => setBusy(false) }
			);
		} catch (e) {
			setBusy(false);
			setError('We could not read one of the files. Try another file.');
		}
	};

	return (
		<>
			<div style={card}>
				<div className="font-extrabold text-16">📄 Your documents (private)</div>
				<div className="text-12" style={{ color: '#64748b' }}>
					Only AfricanShops finance and legal staff see these.
				</div>
				<FilePick label="Identity document" file={idDoc} onPick={setIdDoc} testId="doc-id" />
				<FilePick label="Proof of address" file={address} onPick={setAddress} testId="doc-address" />
			</div>
			<div style={card}>
				<div className="font-extrabold text-16">🧾 Tell us you have paid</div>
				<div className="text-12" style={{ color: '#64748b' }}>
					Amount sent, date and the reference your bank shows.
				</div>
				<input aria-label="Amount sent" inputMode="numeric" value={sent.amount} onChange={(e) => setSent({ ...sent, amount: e.target.value.replace(/\D/g, '') })} style={fieldStyle} />
				<input aria-label="Date sent" type="date" max={today()} value={sent.date} onChange={(e) => setSent({ ...sent, date: e.target.value })} style={fieldStyle} />
				<input aria-label="Bank reference" placeholder="Bank reference" value={sent.ref} onChange={(e) => setSent({ ...sent, ref: e.target.value })} style={fieldStyle} />
				<input aria-label="Contact phone" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
				<FilePick label="Upload your receipt" file={receipt} onPick={setReceipt} testId="doc-receipt" />
				{error && (
					<div role="alert" className="text-13 mt-8" style={{ color: '#b91c1c' }}>
						{error}
					</div>
				)}
				<button type="button" disabled={!ready || busy} onClick={send} style={primaryButton(!ready || busy)}>
					{busy ? 'Sending...' : 'Send for confirmation'}
				</button>
			</div>
		</>
	);
}

/** After the transfer is sent: what we received and where it stands. */
function Progress({ purchase }) {
	const paid = purchase.totalAmountPaid || 0;
	const proofs = purchase.paymentProofs || [];
	const confirmed = purchase.status !== 'PENDING_PAYMENT_VERIFICATION';
	const finished = purchase.status === 'COMPLETED';
	let agreements = 'After that';
	if (finished) agreements = 'Done';
	else if (confirmed) agreements = 'Next';
	const seller = [
		['Our finance team confirms your money arrived', confirmed ? 'Done' : 'Waiting'],
		['Every agreement is signed and settled', agreements],
		['The seller is paid', finished ? 'Done' : 'Last']
	];
	return (
		<>
			<div style={card} data-testid="purchase-progress">
				<div className="font-extrabold text-16">🧾 Your transfer</div>
				{proofs.map((p) => (
					<div key={p.transactionRef + p.uploadedAt} className="text-14 py-4">
						{naira(p.paymentAmount)} sent {String(p.paymentDate).slice(0, 10)} · ref {p.transactionRef}
					</div>
				))}
				<div className="text-13 mt-4" style={{ color: '#64748b' }}>
					Confirmed so far {naira(paid)} of {naira(purchase.totalDue ?? purchase.agreedPrice)}
				</div>
			</div>
			<div style={card}>
				<div className="font-extrabold text-16">📄 Your documents (private)</div>
				{(purchase.userDocuments || []).map((d) => (
					<div key={d.documentType + d.uploadedAt} className="flex justify-between py-4 text-14">
						<span>✅ {DOC_LABEL[d.documentType] || 'Document'}</span>
						<span style={{ color: '#16a34a' }}>Received</span>
					</div>
				))}
			</div>
			<div style={card}>
				<div className="font-extrabold text-16">🔐 When is the seller paid?</div>
				{seller.map(([text, state], i) => (
					<div key={text} className="flex justify-between py-6 text-14">
						<span>
							{i + 1}. {text}
						</span>
						<span className="font-bold" style={{ color: state === 'Done' ? '#16a34a' : '#64748b' }}>
							{state}
						</span>
					</div>
				))}
			</div>
		</>
	);
}

/** Drawing screen 11: pay by bank transfer to AfricanShops; we confirm the money, the agreements are settled, and only then is the seller paid. */
export default function PurchaseRoom() {
	const { offerId: id } = useParams();
	const [search] = useSearchParams();
	const navigate = useNavigate();
	const direct = search.get('direct') === '1';
	const offerId = direct ? undefined : id;
	const quoteQuery = useAcquisitionQuote(offerId, direct ? id : undefined);
	const quote = quoteQuery.data?.data;
	const purchaseQuery = useMyPurchase(quote?.propertyId);
	const purchase = purchaseQuery.data?.data?.acquisition;
	const [docsReady, setDocsReady] = useState(false);

	const left = (
		<div data-testid="purchase-nav">
			<div className="text-22 font-extrabold mb-8">My journey</div>
			{[
				['Viewings', '/realestate/my-inspection-schedules'],
				['Offers', '/realestate/my-offers']
			].map(([label, to]) => (
				<Link key={to} to={to} className="block rounded-xl px-12 py-10 mb-4 text-15 font-semibold" style={{ color: '#0f2a4a', background: '#fff', textDecoration: 'none' }}>
					{label}
				</Link>
			))}
			<div className="block rounded-xl px-12 py-10 mb-4 text-15 font-extrabold" style={{ color: '#fff', background: '#0f2a4a' }}>
				Purchase
			</div>
		</div>
	);

	let stepIndex = docsReady ? 2 : 1;
	if (purchase) stepIndex = STEP_OF[purchase.status] ?? 3;

	let body;
	if (quoteQuery.isLoading || (quote && purchaseQuery.isLoading)) {
		body = <div className="p-32 text-15">Loading your purchase...</div>;
	} else if (!quote) {
		body = (
			<div className="p-32" data-testid="purchase-unavailable">
				<div className="text-20 font-bold">{quoteQuery.error?.response?.data?.message || 'This purchase is not available'}</div>
				<button type="button" onClick={() => navigate(-1)} style={{ color: '#ea580c' }}>
					‹ Back
				</button>
			</div>
		);
	} else {
		body = (
			<div className="p-16" data-testid="purchase-room">
				<div className="text-24 font-extrabold">{quote.home?.title || 'Your purchase'}</div>
				<div className="text-14" style={{ color: '#64748b' }}>
					Agreed price {naira(quote.agreedPrice)} · We confirm your transfer, the agreements are settled, and only then is the seller paid.
				</div>
				<Journey index={stepIndex} />
				{purchase ? (
					<Progress purchase={purchase} />
				) : (
					<>
						<TransferCard quote={quote} />
						<PayForm quote={quote} offerId={offerId} onDocsReady={setDocsReady} />
					</>
				)}
			</div>
		);
	}

	const home = quote?.home;
	const lat = parseFloat(home?.latitude);
	const lng = parseFloat(home?.longitude);
	const items = Number.isFinite(lat) && Number.isFinite(lng) ? [{ id: quote.propertyId, name: home.title, lat, lng }] : [];

	return (
		<EstatesShell
			left={left}
			right={
				<EstatesMap
					items={items}
					detail
					footer={
						quote && (
							<>
								<div style={{ ...card, marginTop: 12 }} data-testid="purchase-summary">
									<div className="font-extrabold text-16 mb-4">Summary</div>
									<div className="flex justify-between text-14 py-2">
										<span>Property price</span>
										<span className="font-bold">{naira(quote.agreedPrice)}</span>
									</div>
									<div className="flex justify-between text-14 py-2">
										<span>Transaction fee</span>
										<span className="font-bold">{naira(quote.legalFee)}</span>
									</div>
									<div className="flex justify-between text-16 py-4 mt-4 font-extrabold" style={{ borderTop: '1px solid #e2e8f0' }}>
										<span>Total</span>
										<span>{naira(quote.totalDue)}</span>
									</div>
								</div>
								{home?.slug && (
									<div style={card}>
										<div className="font-extrabold text-16">💬 Your team</div>
										<div className="text-13" style={{ color: '#64748b' }}>
											Agent and AfricanShops support
										</div>
										<Link to={`/realestate/listings/${home.slug}/view`} className="font-bold text-14" style={{ color: '#ea580c' }}>
											Send a message
										</Link>
									</div>
								)}
							</>
						)
					}
				/>
			}
		>
			{body}
		</EstatesShell>
	);
}
