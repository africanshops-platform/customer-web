import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import Resizer from 'app/utils/Resizer';
import { proofState } from './proofState';
import { useAcquisitionQuote, useMyPurchase, useSendPayment, useSubmitPaymentProof } from 'app/configs/data/server-calls/auth/userapp/a_estates/usePropertyAcquisitionRepo';
import PageSkeleton from 'app/shared-components/loading/PageSkeleton';
import EstatesShell from '../EstatesShell';
import EstatesMap from '../EstatesMap';
import { naira } from '../estateLabels';
import { ActionButton, fieldStyle } from '../home/SidePanel';
import ClienttErrorPage from '../../../components/ClienttErrorPage';
import JourneyNav from '../journey/JourneyNav';

export const STEPS = ['Accepted', 'Documents', 'Transfer', 'We confirm', 'Agreements', 'Handover'];
/** Where a purchase stands on the stepper, by its status. No purchase yet = the buyer is at the Transfer step. */
export const STEP_OF = {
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

function TransferCard({ quote, amount, amountLabel }) {
	const { account, reference } = quote;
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
			{row(amountLabel, naira(amount))}
		</div>
	);
}

/** The forms: the buyer's documents and the proof of the transfer, sent together to create the purchase. */
function PayForm({ quote, offerId, onDocsReady, plan, payNow }) {
	const user = useSelector(selectUser);
	const submit = useSubmitPaymentProof();
	const [phone, setPhone] = useState('');
	const [sent, setSent] = useState({ amount: '', date: today(), ref: '' });
	const amount = sent.amount || String(payNow); // follows the chosen plan until the buyer types their own figure
	const [receipt, setReceipt] = useState(null);
	const [idDoc, setIdDoc] = useState(null);
	const [address, setAddress] = useState(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const files = [receipt, idDoc, address];
	useEffect(() => onDocsReady(Boolean(idDoc && address)), [idDoc, address, onDocsReady]);
	const ready = files.every(Boolean) && phone.trim().length >= 7 && sent.ref.trim() && Number(amount) > 0;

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
						depositAmount: Number(amount),
							...(plan ? { planMonths: plan.months, planDownRate: plan.downRate } : {}),
						paymentProof: {
							transactionRef: sent.ref,
							paymentDate: sent.date,
							paymentAmount: Number(amount),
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
				<input aria-label="Amount sent" inputMode="numeric" value={amount} onChange={(e) => setSent({ ...sent, amount: e.target.value.replace(/\D/g, '') })} style={fieldStyle} />
				<input aria-label="Date sent" type="date" max={today()} value={sent.date} onChange={(e) => setSent({ ...sent, date: e.target.value })} style={fieldStyle} />
				<input aria-label="Bank reference" placeholder="Bank reference" value={sent.ref} onChange={(e) => setSent({ ...sent, ref: e.target.value })} style={fieldStyle} />
				<input aria-label="Contact phone" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
				<FilePick label="Upload your receipt" file={receipt} onPick={setReceipt} testId="doc-receipt" />
				{error && (
					<div role="alert" className="text-13 mt-8" style={{ color: '#b91c1c' }}>
						{error}
					</div>
				)}
				<ActionButton pending={busy} disabled={!ready} onClick={send}>
					Send for confirmation
				</ActionButton>
			</div>
		</>
	);
}

const prettyDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Installments: every dated instalment with what is settled, the next one due, and the next-payment form. */
function PlanCard({ purchase, account }) {
	const { plan } = purchase;
	const send = useSendPayment();
	const awaiting = purchase.status === 'PENDING_PAYMENT_VERIFICATION'; // the deposit is sent but not yet confirmed
	const next = awaiting ? null : plan.next;
	const [sent, setSent] = useState({ date: today(), ref: '' });
	const [receipt, setReceipt] = useState(null);
	const [busy, setBusy] = useState(false);
	const due = next ? Math.min(next.amount, purchase.remainingBalance) : 0;

	const pay = async () => {
		setBusy(true);
		try {
			const url = await toDataUrl(receipt);
			send.mutate(
				{ acquisitionId: purchase.id, paymentProof: { transactionRef: sent.ref, paymentDate: sent.date, paymentAmount: due, paymentMethod: 'Bank Transfer', paymentProofUrl: url } },
				{ onSettled: () => setBusy(false), onSuccess: () => setReceipt(null) }
			);
		} catch (e) {
			setBusy(false);
		}
	};

	return (
		<div style={card} data-testid="plan-card">
			<div className="font-extrabold text-16">📅 Your installment plan</div>
			<div className="text-13 mb-8" style={{ color: '#64748b' }}>
				{Math.round(plan.downRate * 100)}% initial deposit, then {plan.months} monthly payments. Interest {naira(plan.interest)} is already in your total.
			</div>
			{plan.overdue > 0 && (
				<div role="alert" className="rounded-xl p-12 mb-8 text-13" style={{ background: '#fef2f2', color: '#991b1b' }} data-testid="plan-overdue">
					{naira(plan.overdue)} is overdue. A late charge of {naira(plan.lateCharge)} has built up so far.
					{plan.releaseDue ? ' This purchase can now be released.' : ' Please pay soon to avoid losing the home.'}
				</div>
			)}
			<div style={{ maxHeight: 260, overflowY: 'auto' }} data-testid="plan-rows">
				{plan.rows.map((r) => (
					<div key={r.number} className="flex justify-between py-4 text-13" style={{ borderTop: '1px solid #f1f5f9' }}>
						<span>{r.number === 0 ? 'Initial deposit' : `Month ${r.number}`} · {prettyDate(r.dueDate)}</span>
						<span className="font-bold" style={{ color: r.settled ? '#16a34a' : '#0f172a' }}>
							{naira(r.amount)} {r.settled ? '✓' : ''}
						</span>
					</div>
				))}
			</div>
			{awaiting && (
				<div className="rounded-xl p-12 mt-12 text-13" style={{ background: '#fff7ed', color: '#9a3412' }} data-testid="plan-awaiting">
					Your initial deposit is with our finance team for confirmation. Your next payment appears here once it is confirmed.
				</div>
			)}
			{next && (
				<div className="mt-12" data-testid="plan-next">
					<div className="font-bold text-14">Next payment {naira(due)} · due {prettyDate(next.dueDate)}</div>
					{account && (
						<div className="text-12" style={{ color: '#64748b' }}>
							Transfer to {account.accountName}, {account.bankName} {account.accountNumber}
							{purchase.paymentReference ? <>, with the reference <strong data-testid="plan-reference">{purchase.paymentReference}</strong></> : ', using your reference'}.
						</div>
					)}
					<input aria-label="Next payment date" type="date" max={today()} value={sent.date} onChange={(e) => setSent({ ...sent, date: e.target.value })} style={fieldStyle} />
					<input aria-label="Next payment bank reference" placeholder="Bank reference" value={sent.ref} onChange={(e) => setSent({ ...sent, ref: e.target.value })} style={fieldStyle} />
					<FilePick label="Upload your receipt" file={receipt} onPick={setReceipt} testId="plan-receipt" />
					<ActionButton pending={busy} disabled={!receipt || !sent.ref.trim()} onClick={pay}>
						Send this payment
					</ActionButton>
				</div>
			)}
		</div>
	);
}

/** After the transfer is sent: what we received and where it stands. */
function Progress({ purchase, account }) {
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
					<div key={p.proofId || p.transactionRef + p.uploadedAt} className="text-14 py-4">
						{naira(p.paymentAmount)} sent {String(p.paymentDate).slice(0, 10)} · ref {p.transactionRef} ·{' '}
						<span className="font-bold" style={{ color: proofState(p, confirmed).tone }} data-testid="proof-state">
							{proofState(p, confirmed).label}
						</span>
					</div>
				))}
				<div className="text-13 mt-4" style={{ color: '#64748b' }}>
					Confirmed so far {naira(paid)} of {naira(purchase.totalDue ?? purchase.agreedPrice)}
				</div>
			</div>
			{purchase.plan && <PlanCard purchase={purchase} account={account} />}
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

/** How to pay: in full, or by installments (when the seller allows it). The server worked out every figure shown. */
function PlanPicker({ quote, plan, onPick }) {
	const plans = quote.plans || [];
	if (plans.length === 0) return null;
	const rates = [...new Set(plans.map((p) => p.downRate))];
	const months = [...new Set(plans.map((p) => p.months))];
	const choose = (downRate, m) => onPick(plans.find((p) => p.downRate === downRate && p.months === m) || null);
	const chip = (on) => ({ padding: '8px 14px', borderRadius: 999, fontWeight: 700, fontSize: 13, border: `1px solid ${on ? '#0f2a4a' : '#e2e8f0'}`, background: on ? '#0f2a4a' : '#fff', color: on ? '#fff' : '#0f2a4a' });
	return (
		<div style={card} data-testid="plan-picker">
			<div className="font-extrabold text-16 mb-8">How do you want to pay?</div>
			<div className="flex gap-8 mb-8">
				<button type="button" style={chip(!plan)} onClick={() => onPick(null)} data-testid="pay-full">
					Pay in full {naira(quote.totalDue)}
				</button>
				<button type="button" style={chip(Boolean(plan))} onClick={() => choose(plan?.downRate ?? rates[rates.length - 1], plan?.months ?? months[months.length - 1])} data-testid="pay-plan">
					Installments
				</button>
			</div>
			{plan && (
				<>
					<div className="text-13 font-bold mt-8">Initial deposit</div>
					<div className="flex gap-8 mt-4">
						{rates.map((r) => (
							<button key={r} type="button" style={chip(plan.downRate === r)} onClick={() => choose(r, plan.months)}>
								{Math.round(r * 100)}%
							</button>
						))}
					</div>
					<div className="text-13 font-bold mt-8">Pay the rest over</div>
					<div className="flex gap-8 mt-4">
						{months.map((m) => (
							<button key={m} type="button" style={chip(plan.months === m)} onClick={() => choose(plan.downRate, m)}>
								{m} months
							</button>
						))}
					</div>
					<div className="rounded-xl p-12 mt-12 text-13" style={{ background: '#f8fafc' }} data-testid="plan-preview">
						<div className="flex justify-between py-2">
							<span>Pay now (initial deposit)</span>
							<span className="font-bold">{naira(plan.deposit)}</span>
						</div>
						<div className="flex justify-between py-2">
							<span>Then {plan.months} payments of</span>
							<span className="font-bold">{naira(plan.monthly)}</span>
						</div>
						<div className="flex justify-between py-2">
							<span>Interest for the plan</span>
							<span className="font-bold">{naira(plan.interest)}</span>
						</div>
						<div className="flex justify-between py-2" style={{ borderTop: '1px solid #e2e8f0' }}>
							<span>Total with the plan</span>
							<span className="font-bold">{naira(plan.total)}</span>
						</div>
						<div className="text-12 mt-4" style={{ color: '#64748b' }}>
							Paying in full is {naira(quote.totalDue)}. Payments are due on the same date each month. After a 7-day grace, a late payment adds 2% a month.
						</div>
					</div>
				</>
			)}
		</div>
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
	const [plan, setPlan] = useState(null);
	// Plan a payment sends the buyer here with ?plan=<deposit %>-<months>; pick it once the plans have arrived
	const planWanted = search.get('plan');
	useEffect(() => {
		const [pct, months] = String(planWanted || '').split('-').map(Number);
		const found = (quoteQuery.data?.data?.plans || []).find((p) => Math.round(p.downRate * 100) === pct && p.months === months);
		if (found) setPlan((cur) => cur || found);
	}, [planWanted, quoteQuery.data]);
	const payNow = plan ? plan.deposit : quote?.totalDue;


	let stepIndex = docsReady ? 2 : 1;
	if (purchase) stepIndex = STEP_OF[purchase.status] ?? 3;

	let body;
	if (quoteQuery.isLoading || (quote && purchaseQuery.isLoading)) {
		body = <PageSkeleton title="Loading your purchase" body="form" />;
	} else if (!quote) {
		body = (
			<div data-testid="purchase-unavailable">
				<ClienttErrorPage
					message={quoteQuery.error?.response?.data?.message || 'This purchase is not available'}
					onBack={() => navigate(-1)}
					onRetry={() => quoteQuery.refetch()}
				/>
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
					<Progress purchase={purchase} account={quote.account} />
				) : (
					<>
						<PlanPicker quote={quote} plan={plan} onPick={setPlan} />
						<TransferCard quote={quote} amount={payNow} amountLabel={plan ? 'Pay now (initial deposit)' : 'Amount'} />
						<PayForm quote={quote} offerId={offerId} onDocsReady={setDocsReady} plan={plan} payNow={payNow} />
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
			left={<JourneyNav active="Purchase" />}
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
									{quote.legalFee > 0 && (
										<div className="flex justify-between text-14 py-2">
											<span>Transaction fee</span>
											<span className="font-bold">{naira(quote.legalFee)}</span>
										</div>
									)}
									{plan && (
										<div className="flex justify-between text-14 py-2">
											<span>Installment interest</span>
											<span className="font-bold">{naira(plan.interest)}</span>
										</div>
									)}
									<div className="flex justify-between text-16 py-4 mt-4 font-extrabold" style={{ borderTop: '1px solid #e2e8f0' }}>
										<span>Total</span>
										<span>{naira(plan ? plan.total : quote.totalDue)}</span>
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
