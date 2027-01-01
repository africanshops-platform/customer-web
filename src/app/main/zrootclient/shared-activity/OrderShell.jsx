import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { styled } from '@mui/material/styles';
import { PageSkeleton } from 'app/shared-components/loading';
import GetHelp from '../shared-help/GetHelp';
import RightRail from './RightRail';
import ActivitySidebar, { ACTIVITY } from './ActivitySidebar';
import './activity.css';
import './detail.css';

const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
	'& .FusePageSimple-header': {
		backgroundColor: theme.palette.background.paper,
		borderBottomWidth: 1,
		borderStyle: 'solid',
		borderColor: theme.palette.divider
	}
}));

/** The coloured top of one order, stay or job: what it is, where it stands, what was paid, and the steps. */
export function OrderHero({ icon, title, sub, state, tone = 'blue', amountLabel, amount, steps }) {
	return (
		<div className="agd-hero">
			<div className="agd-hero-top">
				<i aria-hidden>{icon}</i>
				<div>
					<h1>{title}</h1>
					{sub && <p>{sub}</p>}
					{state && <span className={`agh-pill ${tone}`}>{state}</span>}
				</div>
				{amount && (
					<div className="agd-amount">
						<small>{amountLabel}</small>
						<strong>{amount}</strong>
					</div>
				)}
			</div>
			{steps && (
				<ol className="agd-steps">
					{steps.map((s, i) => (
						<li key={s.label} className={s.done ? 'd' : ''}>
							<b>{s.done ? '✓' : i + 1}</b>
							<span>{s.label}</span>
							<small>{s.note || (s.done ? 'Done' : 'Waiting')}</small>
						</li>
					))}
				</ol>
			)}
		</div>
	);
}

export function Panel({ icon, title, tone, children }) {
	return (
		<section className={tone ? `agd-panel ${tone}` : 'agd-panel'}>
			{title && (
				<h3>
					<span aria-hidden>{icon}</span> {title}
				</h3>
			)}
			{children}
		</section>
	);
}

export function Fact({ label, children, strong, testId }) {
	if (children === undefined || children === null || children === '') return null;
	return (
		<div className={strong ? 'agd-fact strong' : 'agd-fact'} data-testid={testId}>
			<span>{label}</span>
			<b>{children}</b>
		</div>
	);
}

/** Loading, failed and missing, the same for the four pages. */
export function OrderState({ isLoading, isError, missing, noun }) {
	if (isLoading) return <PageSkeleton title={`Loading your ${noun}`} subtitle="One moment" />;
	return (
		<Panel>
			<p>{isError ? `This ${noun} could not be loaded just now. Please try again.` : missing ? `We could not find that ${noun}.` : ''}</p>
		</Panel>
	);
}

/** One order, stay or repair job (reg-091): the activity sidebar left, the record centre, help and listings right; any map sits under the record. */
function OrderShell({ kind, noun, help, report, aside, children }) {
	const list = ACTIVITY.find((a) => a.kind === kind) || ACTIVITY[0];
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const [leftOpen, setLeftOpen] = useState(!isMobile);
	const [rightOpen, setRightOpen] = useState(!isMobile);
	useEffect(() => {
		setLeftOpen(!isMobile);
		setRightOpen(!isMobile);
	}, [isMobile]);

	return (
		<Root
			header={
				<div className="afa-head">
					<button type="button" onClick={() => setLeftOpen(!leftOpen)}>☰ Menu</button>
					<Link to={list.to} className="agd-back">← My {noun}s</Link>
					<button type="button" onClick={() => setRightOpen(!rightOpen)}>🛟 Help</button>
				</div>
			}
			content={
				<div className="afa agd">
					{children}
					{aside}
				</div>
			}
			leftSidebarOpen={leftOpen}
			leftSidebarOnClose={() => setLeftOpen(false)}
			leftSidebarContent={<ActivitySidebar kind={kind} />}
			rightSidebarOpen={rightOpen}
			rightSidebarOnClose={() => setRightOpen(false)}
			rightSidebarContent={<RightRail noun={noun} report={report} help={help ? <GetHelp {...help} /> : null} />}
			scroll="content"
		/>
	);
}

export default OrderShell;
