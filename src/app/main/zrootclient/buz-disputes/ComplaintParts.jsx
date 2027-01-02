import { useState } from 'react';
import { Link } from 'react-router-dom';
import PillSwitch from '../shared-directory/PillSwitch';
import { decisionOf, moneyOf, naira, nextOf, photosOf, pillOf, stepsOf, titleOf, when } from './complaintModel';
import './complaint.css';

export function Pill({ label, tone, small }) {
	return <span className={`cmp-pill ${tone}${small ? ' small' : ''}`}>{label}</span>;
}

function Picture({ url, size }) {
	return (
		<span
			className="cmp-pic"
			style={{ width: size, height: size, fontSize: size * 0.45, backgroundImage: url ? `url("${url}")` : undefined }}
			aria-hidden
		>
			{url ? null : '📦'}
		</span>
	);
}

/** Left: every complaint, open or decided. `list` is the answer of the list hook for the chosen side of the switch. */
export function ComplaintSideList({ title, list, loading, failed, group, onGroup, current, linkTo, allTo }) {
	const items = list?.items ?? [];
	return (
		<section
			className="cmp-card"
			aria-label={title}
		>
			<h2>{title}</h2>
			<div className="cmp-switch">
				<PillSwitch
					value={group}
					onChange={onGroup}
					options={[
						{ key: 'open', label: 'Open', count: list?.openCount },
						{ key: 'decided', label: 'Decided', count: list?.decidedCount }
					]}
				/>
			</div>
			{loading && <p className="cmp-m">Loading…</p>}
			{failed && <p className="cmp-m">We could not load your complaints just now.</p>}
			{!loading && !failed && !items.length && <p className="cmp-m">{group === 'open' ? 'None open.' : 'None decided yet.'}</p>}
			{items.map((c) => (
				<Link
					key={c.id}
					to={linkTo(c.id)}
					className={c.id === current ? 'cmp-it on' : 'cmp-it'}
					aria-current={c.id === current ? 'page' : undefined}
				>
					<Picture
						url={c.image}
						size={44}
					/>
					<div>
						<b>{titleOf(c).name}</b>
						<div className="cmp-m">{when(c.createdAt)}</div>
						<Pill
							{...pillOf(c.stage)}
							small
						/>
					</div>
				</Link>
			))}
			{(list?.total ?? 0) > items.length && (
				<Link
					to={allTo}
					className="cmp-link"
				>
					See all {list.total}
				</Link>
			)}
		</section>
	);
}

/** What it is about, and what support decided. */
export function ComplaintAbout({ c, side, orderTo }) {
	const { name, reason } = titleOf(c);
	const decision = decisionOf(c, side);
	const facts = [reason, c.item && `Qty ${c.item.quantity}`, c.item && naira(c.item.goodsKobo)].filter(Boolean).join(' · ');
	return (
		<>
			{decision && (
				<div
					className={decision.good ? 'cmp-said good' : 'cmp-said'}
					data-testid="decision"
				>
					<i aria-hidden>{decision.good ? '✓' : 'i'}</i>
					<div>
						<b className="t">{decision.title}</b>
						{decision.text && <p>{decision.text}</p>}
						{c.resolutionNote && (
							<p>
								<b>Support wrote:</b> {c.resolutionNote}
							</p>
						)}
					</div>
				</div>
			)}
			<section className="cmp-card">
				<div className="cmp-row">
					<div className="cmp-item">
						<Picture
							url={c.item?.image}
							size={72}
						/>
						<div>
							<b className="t">{name}</b>
							{facts && <div className="cmp-m">{facts}</div>}
							<div className="cmp-m">
								{side === 'SELLER' ? `Bought by ${c.customerName}` : `Sold by ${c.merchantName}`}
								{c.item && (
									<>
										{' · '}
										<Link
											to={orderTo}
											className="cmp-link"
										>
											Order {c.item.orderCode}
										</Link>
									</>
								)}
							</div>
						</div>
					</div>
					<Pill {...pillOf(c.stage)} />
				</div>
			</section>
		</>
	);
}

export function ComplaintPhotos({ c }) {
	const groups = photosOf(c);
	return (
		<section className="cmp-card">
			<h2>Photos</h2>
			{groups.some((g) => g.photos.length) && <div className="cmp-m">Press a photo to see it full size.</div>}
			<div className="cmp-photos">
				{groups.map((g, i) => (
					<div key={g.title}>
						<b>{g.title}</b>
						{g.photos.length ? (
							<ul>
								{g.photos.map((p, n) => (
									<li key={p.id}>
										<a
											href={p.url}
											target="_blank"
											rel="noreferrer"
											aria-label={`Open photo ${n + 1}, ${g.title.toLowerCase()}`}
										>
											<img
												src={p.url}
												alt={`${g.title}, photo ${n + 1}`}
											/>
										</a>
										<div className="cmp-m">{when(p.at)}</div>
									</li>
								))}
							</ul>
						) : (
							<div className="cmp-m">{i === 0 && c.itemFailed ? 'We could not load these just now. They are safe.' : 'None'}</div>
						)}
					</div>
				))}
			</div>
		</section>
	);
}

/** Everyone's words in order, and the reply box until support decides. `onSend(text, done)`. */
export function ComplaintTalk({ c, side, sending, onSend }) {
	const [text, setText] = useState('');
	const send = () => onSend(text.trim(), () => setText(''));
	return (
		<section className="cmp-card">
			<h2>Messages</h2>
			<div className="cmp-talk">
				{c.messages.map((m) =>
					m.kind === 'LOOKING' ? (
						<div
							key={m.id}
							className="cmp-sys"
						>
							AfricanShops support is looking at this · {when(m.at)}
						</div>
					) : (
						<div
							key={m.id}
							className={`cmp-msg${m.from === side ? ' me' : m.from === 'SUPPORT' ? ' support' : ''}`}
						>
							<div className="cmp-row">
								<b>{m.from === side ? 'You' : m.name}</b>
								<span className="cmp-m">{when(m.at)}</span>
							</div>
							{m.text}
						</div>
					)
				)}
			</div>
			{c.canReply ? (
				<>
					<textarea
						aria-label="Your message"
						placeholder={side === 'SELLER' ? 'Tell support your side' : 'Add anything that helps support decide'}
						maxLength={2000}
						value={text}
						onChange={(e) => setText(e.target.value)}
					/>
					<div
						className="cmp-row"
						style={{ marginTop: 10 }}
					>
						<span className="cmp-m">{side === 'SELLER' ? 'The buyer and support can read this.' : 'The seller and support can read this.'}</span>
						<button
							type="button"
							className="cmp-go"
							disabled={!text.trim() || sending}
							onClick={send}
						>
							{sending ? 'Sending…' : 'Send'}
						</button>
					</div>
				</>
			) : (
				<p
					className="cmp-sys"
					style={{ marginTop: 14 }}
				>
					This complaint is closed, so no more messages can be added.
				</p>
			)}
		</section>
	);
}

/** Right: the money, and where the complaint stands. */
export function ComplaintMoney({ c, side }) {
	const money = moneyOf(c, side);
	return (
		<section
			className="cmp-card hot"
			data-testid="money"
		>
			<div className="cmp-row">
				<h2>Your money</h2>
				{money.pill && <Pill {...money.pill} />}
			</div>
			{money.amount != null && <div className="cmp-big">{naira(money.amount)}</div>}
			<div className="cmp-m">{money.note}</div>
			<ol className="cmp-steps">
				{stepsOf(c).map((s, i) => (
					<li
						key={s.title}
						className={s.mark}
					>
						<i aria-hidden>{s.mark === 'done' ? '✓' : i + 1}</i>
						<div>
							<b>{s.title}</b>
							<div className="cmp-m">{s.sub}</div>
						</div>
					</li>
				))}
			</ol>
		</section>
	);
}

export function SideNote({ title, warm, children }) {
	return (
		<section className={warm ? 'cmp-card warm' : 'cmp-card'}>
			<h2>{title}</h2>
			<div
				className="cmp-m"
				style={{ marginTop: 6 }}
			>
				{children}
			</div>
		</section>
	);
}

export { nextOf };
