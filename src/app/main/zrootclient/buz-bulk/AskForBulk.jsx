/* eslint jsx-a11y/label-has-associated-control: ["error", { "assert": "nesting" }] */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBulkGoods, useCreateBulkRequest, useMyBulkRequests } from 'app/configs/data/server-calls/auth/userapp/a_bulk/useBulkRequestsRepo';
import { useGetKycStatus } from 'app/configs/data/server-calls/auth/userapp/a_kyc/useKycRepo';
import { idOf, usePlaces } from '../shared-directory/places';
import PillSwitch from '../shared-directory/PillSwitch';
import { Frame, Line, LIST, MyList, Photo, StandardLines } from './BulkParts';
import { bags, dayOf, EMPTY, inDays, LONGEST_DAYS, MEASURES, naira, problemOf, smallestPart, toDto } from './bulkModel';

const DRAFT = 'bulk-request-form';
const STEPS = ['What you need', 'Your standard', 'Price and date', 'Check your request'];
const digits = (v, most) => v.replace(/\D/g, '').slice(0, most);

const kept = () => {
	try {
		return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT)) };
	} catch {
		return EMPTY;
	}
};

function Pick({ label, value, options, onChange, disabled }) {
	return (
		<label>
			{label}
			<select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value, options.find((o) => idOf(o) === e.target.value)?.name ?? '')}>
				<option value="">Choose</option>
				{options.map((o) => (
					<option key={idOf(o)} value={idOf(o)}>{o.name}</option>
				))}
			</select>
		</label>
	);
}

/** Ask once, in four steps. What is typed is kept for this visit, so Back or a refresh loses nothing. Nothing is paid here. */
export default function AskForBulk() {
	const navigate = useNavigate();
	const [f, setF] = useState(kept);
	const [step, setStep] = useState(1);
	const [checked, setChecked] = useState(false);
	const top = useRef(null);
	const shownStep = useRef(1);
	const goods = useBulkGoods();
	const mine = useMyBulkRequests();
	const kyc = useGetKycStatus();
	const create = useCreateBulkRequest();
	const places = usePlaces(f.state, f.lga);

	useEffect(() => sessionStorage.setItem(DRAFT, JSON.stringify(f)), [f]);
	// A new step starts at its top, not where the last one was left.
	useEffect(() => {
		if (shownStep.current !== step) top.current?.scrollIntoView?.({ block: 'center' });

		shownStep.current = step;
	}, [step]);

	const set = (more) => {
		setF((old) => ({ ...old, ...more }));
		setChecked(false);
	};
	const good = goods.data?.find((g) => g.key === f.commodity);
	const name = good?.name ?? 'Your goods';
	const q = Number(f.quantity);
	const firstProblem = [1, 2, 3].find((s) => problemOf(s, f));
	const unverified = kyc.data && kyc.data.kycStatus !== 'FULLY_VERIFIED';
	const lastProblem = (firstProblem && problemOf(firstProblem, f)) || (unverified && 'Confirm who you are first.') || (!checked && 'Tick the box to say you have checked it.') || '';
	const problem = step < 4 ? problemOf(step, f) : lastProblem;
	const { standard } = toDto(f);
	const said = { 1: f.quantity && `${name}, ${bags(q)}`, 2: f.limits.moisture && `Moisture at most ${f.limits.moisture}%`, 3: f.unitPrice && `${naira(f.unitPrice)} a bag, ${f.openDays} days` };
	const next = () => {
		if (step < 4) return setStep(step + 1);

		return create.mutate(toDto(f), {
			onSuccess: (request) => {
				sessionStorage.removeItem(DRAFT);
				navigate(`${LIST}/${request.id}/view`, { replace: true });
			}
		});
	};
	const waiting = create.isLoading ? 'Saving…' : 'Save and go to payment';

	return (
		<Frame
			title="Ask for a large quantity"
			back
			left={
				<>
					<section className="cmp-card">
						<h2>Ask in four steps</h2>
						{STEPS.map((label, i) => {
							const n = i + 1;
							const done = n < 4 && !problemOf(n, f);

							return (
								<button
									key={label}
									type="button"
									className={`blk-step${done && n !== step ? ' done' : ''}`}
									aria-current={n === step ? 'step' : undefined}
									disabled={n > (firstProblem ?? 4)}
									onClick={() => setStep(n)}
								>
									{done && n !== step ? '✓' : `${n}.`} {label}
									{done && said[n] && <small>{said[n]}</small>}
								</button>
							);
						})}
					</section>
					<MyList query={mine} />
				</>
			}
			right={
				<>
					<section className="cmp-card">
						<h2>What you will pay</h2>
						<Line label={q && f.unitPrice ? `${bags(q)} at ${naira(f.unitPrice)}` : 'Goods'}>{q && f.unitPrice ? naira(q * Number(f.unitPrice)) : 'Not set yet'}</Line>
						<p className="cmp-m">Inspection, delivery and the transaction fee are added and shown to you before you pay.</p>
					</section>
					<section className="cmp-card">
						<h2>Your money waits</h2>
						<p className="cmp-m">We hold it. A seller is paid only for bags that passed your standard and reached you. Bags never found are refunded to you.</p>
					</section>
					<section className="cmp-card">
						<h2>If you change your mind</h2>
						<p className="cmp-m">Cancel free until the first seller offers. After that, only if it does not fill by the closing date.</p>
					</section>
				</>
			}
		>
			<section className="blk-hero" ref={top}>
				<Photo commodity={f.commodity || 'yellow-maize'} />
				<div>
					<h1>{step === 1 ? 'Need more than one seller has?' : `${name}, ${bags(q)}`}</h1>
					<p>
						{
							[
								'Ask once. Sellers in one market fill it together, and every bag is checked before it leaves.',
								'Sellers and the inspector will work from what you set here.',
								'Every seller is paid the same price. They cannot bid it up.',
								'After you pay, the goods, the price and the standard cannot change.'
							][step - 1]
						}
					</p>
				</div>
			</section>

			{step === 1 && (
				<>
					<section className="cmp-card">
						<h2 className="q">What do you need?</h2>
						{goods.isLoading && <p className="cmp-m">Loading the goods…</p>}
						{goods.isError && <p className="cmp-m">The goods could not be loaded. <button type="button" style={{ fontWeight: 700 }} onClick={() => goods.refetch()}>Try again</button></p>}
						<div className="blk-goods">
							{(goods.data ?? []).map((g) => (
								<button
									key={g.key}
									type="button"
									className="blk-pick"
									aria-pressed={g.key === f.commodity}
									onClick={() => set({ commodity: g.key, unitKg: g.unitKg.includes(f.unitKg) ? f.unitKg : g.unitKg[0] })}
								>
									<Photo commodity={g.key} />
									{g.name}
									<small>{g.unitKg.join(' or ')} kg bags</small>
								</button>
							))}
						</div>
					</section>
					<section className="cmp-card">
						<h2 className="q">How much, and where to?</h2>
						<div className="blk-f">
							<label>
								How many bags
								<input inputMode="numeric" value={f.quantity} onChange={(e) => set({ quantity: digits(e.target.value, 6), minPart: '' })} />
							</label>
							<label>
								Bag size
								<select value={f.unitKg} onChange={(e) => set({ unitKg: Number(e.target.value) })}>
									{(good?.unitKg ?? [f.unitKg]).map((kg) => (
										<option key={kg} value={kg}>{kg} kg</option>
									))}
								</select>
							</label>
							<label>
								Deliver to
								<input value={f.deliverTo} maxLength={200} placeholder="Street, town and state" onChange={(e) => set({ deliverTo: e.target.value })} />
							</label>
						</div>
						<b>Which market collects the goods?</b>
						<div className="blk-f" style={{ marginTop: 8 }}>
							<Pick label="State" value={f.state} options={places.states} onChange={(state) => set({ state, lga: '', marketId: '', marketName: '' })} />
							<Pick label="Local government" value={f.lga} options={places.lgas} disabled={!f.state} onChange={(lga) => set({ lga, marketId: '', marketName: '' })} />
							<Pick label="Market" value={f.marketId} options={places.markets} disabled={!f.lga} onChange={(marketId, marketName) => set({ marketId, marketName })} />
						</div>
						<b>If sellers cannot bring all of it</b>
						<div className="blk-foot" style={{ marginTop: 8, justifyContent: 'flex-start' }}>
							<PillSwitch
								value={f.all ? 'all' : 'some'}
								onChange={(key) => set({ all: key === 'all' })}
								options={[
									{ key: 'all', label: 'Return my money' },
									{ key: 'some', label: 'Take a part' }
								]}
							/>
							{!f.all && (
								<label>
									At least{' '}
									<input
										className="solo"
										style={{ display: 'inline-block', width: 110 }}
										inputMode="numeric"
										aria-label="The least you will take"
										value={f.acceptAtLeast}
										onChange={(e) => set({ acceptAtLeast: digits(e.target.value, 6) })}
									/>{' '}
									bags
								</label>
							)}
						</div>
					</section>
				</>
			)}

			{step === 2 && (
				<>
					<section className="cmp-card">
						<h2 className="q">What standard must it meet?</h2>
						<div className="blk-f">
							{MEASURES.map(([key, label]) => (
								<label key={key}>
									{label}, at most %
									<input
										inputMode="decimal"
										value={f.limits[key]}
										placeholder={key === 'moisture' ? 'for example 13' : 'leave empty if any'}
										onChange={(e) => set({ limits: { ...f.limits, [key]: (e.target.value.replace(',', '.').match(/^\d{0,3}(\.\d?)?/) ?? [''])[0] } })}
									/>
								</label>
							))}
						</div>
						<label className="blk-check">
							<input type="checkbox" checked={f.noLiveInsects} onChange={(e) => set({ noLiveInsects: e.target.checked })} />
							<span>No live insects</span>
						</label>
						<p className="blk-note">Measured at the warehouse on every seller’s bags. Ready-made grades open once a grain standards body has confirmed them, so for now you write your own limits.</p>
					</section>
					<section className="cmp-card">
						<h2 className="q">Packing and crop</h2>
						<div className="blk-f">
							<label>
								Packing
								<input value={f.packing} maxLength={80} placeholder="for example new sacks" onChange={(e) => set({ packing: e.target.value })} />
							</label>
							<label>
								Crop year
								<select value={f.cropYear} onChange={(e) => set({ cropYear: e.target.value })}>
									<option value="">Any</option>
									{[0, 1, 2].map((back) => (
										<option key={back}>{new Date().getFullYear() - back}</option>
									))}
								</select>
							</label>
						</div>
						<div className="blk-f">
							<label>
								Anything else sellers must know
								<textarea style={{ marginTop: 4 }} maxLength={500} value={f.note} onChange={(e) => set({ note: e.target.value })} />
							</label>
						</div>
						<p className="cmp-m">Sellers read this. Please do not put your name, phone number or address here.</p>
					</section>
				</>
			)}

			{step === 3 && (
				<>
					<section className="cmp-card">
						<h2 className="q">What will you pay for a bag?</h2>
						<div className="blk-f">
							<label>
								Your price for {f.unitKg} kg, in naira
								<input inputMode="numeric" value={f.unitPrice && Number(f.unitPrice).toLocaleString('en-NG')} onChange={(e) => set({ unitPrice: digits(e.target.value, 9).replace(/^0+/, '') })} />
							</label>
							<label>
								Smallest part a seller may bring, in bags
								<input inputMode="numeric" value={f.minPart} placeholder={String(smallestPart(q))} onChange={(e) => set({ minPart: digits(e.target.value, 6) })} />
							</label>
						</div>
						<p className="cmp-m">It cannot change after you pay.</p>
					</section>
					<section className="cmp-card">
						<h2 className="q">Until when can sellers offer?</h2>
						<div className="blk-goods">
							{[3, 7, LONGEST_DAYS].map((days) => (
								<button key={days} type="button" className="blk-pick" aria-pressed={f.openDays === days} onClick={() => set({ openDays: days })}>
									{days} days
									<small>{days === LONGEST_DAYS ? 'The longest' : `About ${dayOf(inDays(days))}`}</small>
								</button>
							))}
						</div>
						<p className="cmp-m" style={{ marginTop: 10 }}>The days start when you pay.</p>
					</section>
				</>
			)}

			{step === 4 && (
				<section className="cmp-card">
					<div className="blk-two">
						<div>
							<h2>The goods</h2>
							<Line label={name}>{bags(q)} of {f.unitKg} kg</Line>
							<Line label="Collected at">{f.marketName}</Line>
							<Line label="Delivered to">{f.deliverTo}</Line>
							<Line label="You accept">{f.all ? 'All of it, or your money back' : `At least ${bags(f.acceptAtLeast)}`}</Line>
							<Line label="Price for one bag">{naira(f.unitPrice)}</Line>
							<Line label="Sellers can offer for">{f.openDays} days</Line>
						</div>
						<div>
							<h2>Your standard</h2>
							<StandardLines standard={standard} />
						</div>
					</div>
					{unverified && (
						<p className="blk-note">
							Only verified buyers can ask for a large quantity. <Link to="/africanshops/finance-v2/kyc">Confirm who you are</Link>, then come back: what you typed is kept.
						</p>
					)}
					<label className="blk-check">
						<input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
						<span>I have checked the goods, the price and the standard.</span>
					</label>
				</section>
			)}

			<section className="cmp-card">
				<div className="blk-foot" style={{ marginTop: 0 }}>
					<button type="button" className="blk-back" onClick={() => (step > 1 ? setStep(step - 1) : navigate(LIST))}>Back</button>
					<span className="cmp-m" role="status">{problem}</span>
					<button type="button" className="cmp-go" disabled={Boolean(problem) || create.isLoading} onClick={next}>
						{step < 4 ? `Next: ${STEPS[step].toLowerCase()}` : waiting}
					</button>
				</div>
			</section>
		</Frame>
	);
}
