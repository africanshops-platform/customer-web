import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { selectUser } from 'src/app/auth/user/store/userSlice';
import Resizer from 'app/utils/Resizer';
import { proofState } from './proofState';
import AgreementCard from './AgreementCard';
import { moneyIsHeld, sellerSteps } from './agreementState';
import { useAcquisitionQuote, useMyPurchase, useSendDocuments, useSendPayment, useSubmitPaymentProof } from 'app/configs/data/server-calls/auth/userapp/a_estates/usePropertyAcquisitionRepo';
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

export function Journey({ index, documentsAgain = false }) {
	return (
		<div className="flex my-16" data-testid="purchase-journey">
			{STEPS.map((label, i) => {
				let colour = '#98a2b3';
				// Asked for again: Documents is the step to do, and nothing after the confirmed money moves on until then.
				const redo = documentsAgain && STEPS[i] === 'Documents';
				const done = i < index && !redo;
				if (done) colour = '#16a34a';
				else if (redo || (i === index && !documentsAgain)) colour = '#ea580c';
				return (
					<div key={label} className="flex-1 min-w-0 text-center text-11 font-extrabold break-words" style={{ color: colour }}>
						<div className="mx-auto mb-4 flex items-center justify-center rounded-full text-white" style={{ width: 26, height: 26, background: colour }}>
							{done ? '✓' : i + 1}
						</div>
						{label}
					</div>
				);
			})}
		</div>
	);
}

/** Each step of buying has its own colour, one verb as its title and one sentence saying what it is for (reg-345, founder-approved drawing customer-purchase-room-v1). */
export const STEP_COLOUR = { 1: '#4f46e5', 2: '#0d9488', 3: '#d97706', 4: '#ea580c' };
const NEXT_HINT = { 2: 'Next', 3: 'Then', 4: 'Last step' };

export function StepShell({ n, title, sub, cur, testId, children }) {
	const c = STEP_COLOUR[n];
	const done = n < cur;
	const now = n === cur;
	const locked = n > cur;
	let chip = NEXT_HINT[n];
	if (done) chip = 'Done ✓';
	else if (now) chip = 'Your turn';
	let chipStyle = { background: '#e2e8f0', color: '#475569' };
	if (done) chipStyle = { background: '#dcfce7', color: '#15803d' };
	else if (now) chipStyle = { background: c, color: '#fff' };
	return (
		<section
			data-testid={testId}
			data-step-state={done ? 'done' : now ? 'now' : 'locked'}
			style={{
				background: '#fff',
				borderRadius: 18,
				marginBottom: 14,
				overflow: 'hidden',
				border: `2px solid ${now ? c : 'transparent'}`,
				boxShadow: now ? `0 6px 22px ${c}38` : '0 1px 3px rgba(15,42,74,.08)',
				opacity: locked ? 0.55 : 1,
				transition: 'all .25s'
			}}
		>
			<div className="flex items-center gap-12" style={{ padding: '14px 16px', background: `${c}1a`, borderBottom: `1px solid ${c}40` }}>
				<div className="flex items-center justify-center font-extrabold text-white" style={{ width: 38, height: 38, borderRadius: 999, background: c, fontSize: 18, flex: 'none' }}>
					{done ? '✓' : n}
				</div>
				<div className="flex-1">
					<div className="font-extrabold" style={{ color: c, fontSize: 17 }}>
						{title}
					</div>
					<div className="text-13" style={{ color: '#475569' }}>
						{sub}
					</div>
				</div>
				<span className="font-extrabold text-12" style={{ borderRadius: 999, padding: '3px 12px', ...chipStyle }}>
					{chip}
				</span>
			</div>
			<div style={{ padding: 16 }} inert={locked ? '' : undefined}>
				{children}
			</div>
		</section>
	);
}

const STEP_LINE = ['', 'Step 1 of 4: choose how you want to pay', 'Step 2 of 4: send the transfer', 'Step 3 of 4: upload your documents', 'Step 4 of 4: tell us you have paid'];
export function TopProgress({ cur, extra = 0 }) {
	const pct = Math.min(100, ((cur - 1) / 4) * 100 + extra * 5);
	return (
		<div data-testid="purchase-progressbar" style={{ ...card, marginBottom: 14 }}>
			<div className="font-extrabold text-15">{STEP_LINE[cur]}</div>
			<div style={{ height: 10, background: '#e2e8f0', borderRadius: 8, overflow: 'hidden', marginTop: 8 }}>
				<div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg,#16a34a,#22c55e)', transition: 'width .5s' }} />
			</div>
		</div>
	);
}

/** A value with a Copy button; the label flips to "Copied ✓" for a moment. */
export function CopyButton({ value, light = false, label = 'Copy' }) {
	const [done, setDone] = useState(false);
	const copy = () => {
		try {
			navigator.clipboard?.writeText(String(value));
		} catch (e) {
			/* copying is a convenience; the text stays on screen */
		}
		setDone(true);
		setTimeout(() => setDone(false), 1300);
	};
	let bg = 'rgba(255,255,255,.18)';
	let fg = '#fff';
	if (light) {
		bg = '#92400e';
	}
	if (done) {
		bg = '#bbf7d0';
		fg = '#14532d';
	}
	return (
		<button type="button" onClick={copy} aria-label={`${label} ${value}`} className="font-extrabold text-12" style={{ border: 0, borderRadius: 8, padding: '5px 11px', background: bg, color: fg }}>
			{done ? 'Copied ✓' : label}
		</button>
	);
}

/** A tap-to-add card for one document. */
function DropCard({ icon, label, file, onPick, testId }) {
	const input = useRef(null);
	return (
		<button
			type="button"
			onClick={() => input.current?.click()}
			style={{ border: `2px ${file ? 'solid' : 'dashed'} ${file ? '#22c55e' : '#fbbf24'}`, borderRadius: 14, padding: '18px 10px', textAlign: 'center', background: file ? '#f0fdf4' : '#fffbeb', transition: 'all .2s', width: '100%' }}
		>
			<div style={{ fontSize: 26 }}>{icon}</div>
			<div className="font-bold">{label}</div>
			<div className="text-13 break-words" style={{ color: file ? '#15803d' : '#92400e' }}>
				{file ? `Added ✓ ${file.name}` : 'Tap to add (photo or PDF)'}
			</div>
			<input ref={input} type="file" aria-label={label} accept="image/*,application/pdf" hidden data-testid={testId} onChange={(e) => onPick(e.target.files?.[0] || null)} />
		</button>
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

function TransferCard({ quote, amount, cur, onDone }) {
	const { account, reference } = quote;
	const field = (k, v) => (
		<div className="flex items-center justify-between" style={{ padding: '8px 0', borderTop: '1px solid rgba(255,255,255,.2)' }}>
			<div>
				<div style={{ fontSize: 11, opacity: 0.8 }}>{k}</div>
				<div className="font-extrabold" style={{ fontSize: 16 }}>
					{v}
				</div>
			</div>
			<CopyButton value={v} />
		</div>
	);
	return (
		<StepShell n={2} cur={cur} testId="transfer-card" title="Send the money" sub="Make one bank transfer to this account. Nothing is paid on this page.">
			{account ? (
				<div style={{ background: 'linear-gradient(135deg,#0f766e,#115e59)', color: '#fff', borderRadius: 16, padding: 18 }}>
					<div style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', opacity: 0.85 }}>Pay only to this account</div>
					<div className="font-extrabold" style={{ fontSize: 30, margin: '4px 0 12px' }} data-testid="transfer-amount">
						{naira(amount)}
					</div>
					{field('Account name', account.accountName)}
					{field('Bank', account.bankName)}
					{field('Account number', account.accountNumber)}
				</div>
			) : (
				<div className="rounded-xl p-12 text-13" style={{ background: '#fff7ed', color: '#9a3412' }}>
					The company account is not set up yet. Please try again shortly or message support before you transfer anything.
				</div>
			)}
			<div className="flex items-center justify-between font-bold" style={{ background: '#fef3c7', color: '#92400e', borderRadius: 10, padding: '8px 12px', marginTop: 10 }}>
				<span>
					Put this reference in your transfer: <strong data-testid="transfer-reference">{reference}</strong>
				</span>
				<CopyButton value={reference} light />
			</div>
			<div className="text-13" style={{ marginTop: 10, background: '#fff7ed', borderLeft: '4px solid #ea580c', borderRadius: 8, padding: '8px 12px', color: '#9a3412' }}>
				Never send money to an individual. AfricanShops never asks you to pay anywhere else.
			</div>
			<ActionButton gap={2} disabled={!account} onClick={onDone}>
				I have made the transfer ›
			</ActionButton>
		</StepShell>
	);
}

/** Steps 3 and 4: the buyer's documents, then the proof of the transfer, sent together to create the purchase. */
function PayForm({ quote, offerId, cur, go, plan, payNow }) {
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
	// both documents added: move the buyer on to the last step
	useEffect(() => {
		if (idDoc && address && cur === 3) go(4);
	}, [idDoc, address, cur, go]);
	const ready = files.every(Boolean) && phone.trim().length >= 7 && sent.ref.trim() && Number(amount) > 0;
	const check = [
		['Identity document', Boolean(idDoc)],
		['Proof of address', Boolean(address)],
		['Receipt', Boolean(receipt)],
		['Bank reference', Boolean(sent.ref.trim())],
		['Contact phone', phone.trim().length >= 7]
	];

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

	const label = { fontSize: 12, fontWeight: 800, color: '#64748b' };
	return (
		<>
			<StepShell n={3} cur={cur} testId="documents-card" title="Upload your documents" sub="Private: only AfricanShops finance and legal staff can see them.">
				<div className="grid grid-cols-2 gap-10">
					<DropCard icon="🪪" label="Identity document" file={idDoc} onPick={setIdDoc} testId="doc-id" />
					<DropCard icon="🏠" label="Proof of address" file={address} onPick={setAddress} testId="doc-address" />
				</div>
			</StepShell>
			<StepShell n={4} cur={cur} testId="proof-card" title="Tell us you have paid" sub="Add what your bank shows. We confirm it, then the agreements start.">
				<div className="grid grid-cols-2 gap-10">
					<label style={label}>
						Amount sent
						<input aria-label="Amount sent" inputMode="numeric" value={amount} onChange={(e) => setSent({ ...sent, amount: e.target.value.replace(/\D/g, '') })} style={fieldStyle} />
					</label>
					<label style={label}>
						Date
						<input aria-label="Date sent" type="date" max={today()} value={sent.date} onChange={(e) => setSent({ ...sent, date: e.target.value })} style={fieldStyle} />
					</label>
					<label style={label}>
						Bank reference
						<input aria-label="Bank reference" placeholder="From your bank receipt" value={sent.ref} onChange={(e) => setSent({ ...sent, ref: e.target.value })} style={fieldStyle} />
					</label>
					<label style={label}>
						Contact phone
						<input aria-label="Contact phone" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
					</label>
				</div>
				<FilePick label="Upload your receipt" file={receipt} onPick={setReceipt} testId="doc-receipt" />
				<div className="text-13 mt-12" data-testid="proof-checklist">
					{check.map(([k, v]) => (
						<div key={k} style={{ padding: '2px 0', color: v ? '#15803d' : '#64748b', fontWeight: v ? 700 : 400 }}>
							{v ? '✓ ' : '○ '}
							{k}
						</div>
					))}
				</div>
				{error && (
					<div role="alert" className="text-13 mt-8" style={{ color: '#b91c1c' }}>
						{error}
					</div>
				)}
				<ActionButton gap={2} pending={busy} disabled={!ready} onClick={send}>
					Send for confirmation
				</ActionButton>
			</StepShell>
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

/** Staff asked for the documents again: the buyer is told why and sends new copies. */
function DocumentsAgain({ purchase }) {
	const [identity, setIdentity] = useState(null);
	const [address, setAddress] = useState(null);
	const [problem, setProblem] = useState('');
	const [reading, setReading] = useState(false);
	const send = useSendDocuments();
	const busy = reading || send.isLoading;

	const submit = async () => {
		const chosen = [
			['IDENTITY_DOCUMENT', identity],
			['PROOF_OF_ADDRESS', address]
		].filter(([, file]) => file);
		if (chosen.some(([, file]) => file.size > MAX_FILE_MB * 1024 * 1024)) {
			setProblem(`Each file must be under ${MAX_FILE_MB} MB.`);
			return;
		}

		setProblem('');
		setReading(true);
		try {
			const documents = await Promise.all(chosen.map(async ([documentType, file]) => ({ documentType, documentFile: await toDataUrl(file) })));
			await send.mutateAsync({ acquisitionId: purchase.id, documents });
			setIdentity(null);
			setAddress(null);
		} catch (error) {
			setProblem(error?.response?.data?.message || 'Your documents could not be sent. Please try again.');
		} finally {
			setReading(false);
		}
	};

	return (
		<div style={{ ...card, border: '2px solid #dc2626' }} data-testid="documents-again">
			<div className="font-extrabold text-16">📄 We need your documents again</div>
			<div className="rounded-xl p-12 mt-8 text-13 font-bold" style={{ background: '#fee2e2', color: '#991b1b' }}>
				From AfricanShops: “{purchase.documentsAskedAgain}”
			</div>
			<div className="text-13 mt-8 mb-8" style={{ color: '#64748b' }}>
				Your money is safe and still held. Send new copies and we will check them.
			</div>
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
				<DropCard icon="🪪" label="Identity document" file={identity} onPick={setIdentity} testId="again-identity" />
				<DropCard icon="🏠" label="Proof of address" file={address} onPick={setAddress} testId="again-address" />
			</div>
			{problem && (
				<div className="text-13 font-bold mt-8" style={{ color: '#b91c1c' }}>
					{problem}
				</div>
			)}
			<ActionButton gap={2} pending={busy} disabled={!identity && !address} onClick={submit}>
				Send documents
			</ActionButton>
		</div>
	);
}

/** After the transfer is sent: what we received and where it stands. */
function Progress({ purchase, account, messageTo }) {
	const paid = purchase.totalAmountPaid || 0;
	const proofs = purchase.paymentProofs || [];
	const confirmed = purchase.status !== 'PENDING_PAYMENT_VERIFICATION';
	const seller = sellerSteps(purchase);
	return (
		<>
			{purchase.documentsAskedAgain && <DocumentsAgain purchase={purchase} />}
			<AgreementCard purchase={purchase} messageTo={messageTo} />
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
			{moneyIsHeld(purchase) && (
				<div style={{ ...card, background: 'linear-gradient(135deg,#0b2d52,#1d4f86)', color: '#fff' }} data-testid="money-held">
					<div className="text-13">Your money</div>
					<div className="font-extrabold" style={{ fontSize: 24 }}>
						{naira(purchase.totalAmountPaid)}
					</div>
					<div className="text-12" style={{ color: '#cfe0f4' }}>
						Held by AfricanShops. The seller has not been paid.
					</div>
				</div>
			)}
		</>
	);
}

/** Step 1: how to pay, in full or by installments (when the seller allows it). The server worked out every figure shown. */
function PlanPicker({ quote, plan, onPick, cur, onDone }) {
	const plans = quote.plans || [];
	const rates = [...new Set(plans.map((p) => p.downRate))];
	const months = [...new Set(plans.map((p) => p.months))];
	const choose = (downRate, m) => onPick(plans.find((p) => p.downRate === downRate && p.months === m) || null);
	const pill = (on) => ({ padding: '7px 16px', borderRadius: 999, fontWeight: 700, border: `1.5px solid ${on ? '#4f46e5' : '#cbd5e1'}`, background: on ? '#4f46e5' : '#fff', color: on ? '#fff' : '#0f2a4a' });
	const tile = (on) => ({ textAlign: 'left', border: `2px solid ${on ? '#4f46e5' : '#e2e8f0'}`, borderRadius: 14, padding: 14, background: on ? '#eef2ff' : '#fff', boxShadow: on ? '0 4px 14px rgba(79,70,229,.2)' : 'none', transition: 'all .2s' });
	const label = { fontSize: 12, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', margin: '14px 0 6px' };
	return (
		<StepShell n={1} cur={cur} testId="plan-picker" title="Choose how to pay" sub="Pick one: all at once, or a deposit now and monthly payments.">
			<div className={plans.length ? 'grid grid-cols-2 gap-10' : ''}>
				<button type="button" style={tile(!plan)} onClick={() => onPick(null)} data-testid="pay-full">
					<div className="font-extrabold" style={{ fontSize: 20 }}>
						Pay in full
					</div>
					<div className="text-13" style={{ color: '#64748b' }}>
						{naira(quote.totalDue)}, no interest
					</div>
				</button>
				{plans.length > 0 && (
					<button type="button" style={tile(Boolean(plan))} onClick={() => choose(plan?.downRate ?? rates[rates.length - 1], plan?.months ?? months[months.length - 1])} data-testid="pay-plan">
						<div className="font-extrabold" style={{ fontSize: 20 }}>
							Pay in installments
						</div>
						<div className="text-13" style={{ color: '#64748b' }}>
							Deposit now, then monthly
						</div>
					</button>
				)}
			</div>
			{plan && (
				<>
					<div style={label}>Deposit now</div>
					<div className="flex gap-8 flex-wrap">
						{rates.map((r) => (
							<button key={r} type="button" style={pill(plan.downRate === r)} onClick={() => choose(r, plan.months)}>
								{Math.round(r * 100)}%
							</button>
						))}
					</div>
					<div style={label}>Pay the rest over</div>
					<div className="flex gap-8 flex-wrap">
						{months.map((m) => (
							<button key={m} type="button" style={pill(plan.months === m)} onClick={() => choose(plan.downRate, m)}>
								{m} months
							</button>
						))}
					</div>
				</>
			)}
			<div className="rounded-xl p-14 mt-14" style={{ background: '#f8fafc' }} data-testid="plan-preview">
				<div className="font-extrabold text-12" style={{ color: '#64748b', textTransform: 'uppercase' }}>
					You pay today
				</div>
				<div className="font-extrabold" style={{ fontSize: 30, color: '#4f46e5' }} data-testid="pay-today">
					{naira(plan ? plan.deposit : quote.totalDue)}
				</div>
				<div data-testid="plan-blocks" style={{ display: 'flex', gap: 3, margin: '10px 0 4px', alignItems: 'flex-end', height: 46 }}>
					<div style={{ flex: plan ? 3.2 : 1, height: '100%', background: '#4f46e5', borderRadius: 3 }} />
					{plan && Array.from({ length: plan.months }, (_, i) => <div key={i} style={{ flex: 1, height: '38%', background: '#a5b4fc', borderRadius: 3 }} />)}
				</div>
				<div className="text-12" style={{ color: '#64748b' }}>
					{plan ? `then ${plan.months} monthly payments of ${naira(plan.monthly)}` : 'One transfer, nothing more to pay.'}
				</div>
				<div className="mt-8 text-14">
					<div className="flex justify-between py-2">
						<span>Price of the home</span>
						<span className="font-bold">{naira(quote.agreedPrice)}</span>
					</div>
					{plan && (
						<div className="flex justify-between py-2">
							<span>Interest for the plan</span>
							<span className="font-bold">{naira(plan.interest)}</span>
						</div>
					)}
					<div className="flex justify-between py-2" style={{ borderTop: '1px solid #e2e8f0' }}>
						<span>Total you will pay</span>
						<span className="font-bold">{naira(plan ? plan.total : quote.totalDue)}</span>
					</div>
				</div>
				<div className="text-12 mt-4" style={{ color: '#64748b' }}>
					{plan
						? `The deposit is ${Math.round(plan.downRate * 100)}% of the total with the plan. Payments are due on the same date each month. After a 7-day grace, a late payment adds 2% a month.`
						: 'Paying in full has no interest.'}
				</div>
			</div>
			<ActionButton gap={2} onClick={onDone}>
				Continue to payment details ›
			</ActionButton>
		</StepShell>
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
	const [cur, setCur] = useState(1);
	const go = useCallback((n) => setCur((c) => Math.max(c, n)), []);
	const [plan, setPlan] = useState(null);
	// Plan a payment sends the buyer here with ?plan=<deposit %>-<months>; pick it once the plans have arrived
	const planWanted = search.get('plan');
	useEffect(() => {
		const [pct, months] = String(planWanted || '').split('-').map(Number);
		const found = (quoteQuery.data?.data?.plans || []).find((p) => Math.round(p.downRate * 100) === pct && p.months === months);
		if (found) setPlan((cur) => cur || found);
	}, [planWanted, quoteQuery.data]);
	const payNow = plan ? plan.deposit : quote?.totalDue;


	const stepIndex = purchase ? (STEP_OF[purchase.status] ?? 3) : 1;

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
				{purchase ? (
					<>
						<Journey index={stepIndex} documentsAgain={Boolean(purchase?.documentsAskedAgain)} />
						<Progress purchase={purchase} account={quote.account} messageTo={quote.home?.slug ? `/realestate/listings/${quote.home.slug}/view` : null} />
					</>
				) : (
					<>
						<TopProgress cur={cur} />
						<PlanPicker quote={quote} plan={plan} onPick={setPlan} cur={cur} onDone={() => go(2)} />
						<TransferCard quote={quote} amount={payNow} cur={cur} onDone={() => go(3)} />
						<PayForm quote={quote} offerId={offerId} cur={cur} go={go} plan={plan} payNow={payNow} />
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
