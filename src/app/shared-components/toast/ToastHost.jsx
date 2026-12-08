import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { dismissToast, getState, subscribe } from './toastStore';

const SHADES = {
	success: { c: '#15803d', bg: '#ecfdf3', bd: '#bbf7d0', word: 'Done', icon: 'M5 12l4 4 10-10' },
	info: { c: '#1d4ed8', bg: '#eff6ff', bd: '#bfdbfe', word: 'Note', icon: 'M12 8v.01M12 11v5' },
	warning: { c: '#b45309', bg: '#fffbeb', bd: '#fde68a', word: 'Careful', icon: 'M12 8v5M12 16v.01' },
	error: { c: '#b91c1c', bg: '#fef2f2', bd: '#fecaca', word: 'Problem', icon: 'M7 7l10 10M17 7L7 17' },
	loading: { c: '#c2410c', bg: '#fff7ed', bd: '#fed7aa', word: 'Working', icon: '' }
};
const LOGO = 'assets/images/afslogo/afslogo.png';
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Toast({ t }) {
	const s = SHADES[t.type] || SHADES.info;
	const [paused, setPaused] = useState(false);
	const [left, setLeft] = useState(t.duration);
	const last = useRef(Date.now());

	useEffect(() => {
		setLeft(t.duration);
		last.current = Date.now();
	}, [t.stamp, t.duration]);

	useEffect(() => {
		if (!t.duration) return undefined;
		const timer = setInterval(() => {
			const now = Date.now();
			const dt = now - last.current;
			last.current = now;
			if (paused) return;
			setLeft((l) => {
				const n = l - dt;
				if (n <= 0) dismissToast(t.id);

				return n;
			});
		}, 100);

		return () => clearInterval(timer);
	}, [t.id, t.duration, paused, t.stamp]);

	const pct = t.duration ? Math.max(0, (left / t.duration) * 100) : 0;

	return (
		<div
			role={t.type === 'error' ? 'alert' : 'status'}
			onMouseEnter={() => setPaused(true)}
			onMouseLeave={() => { last.current = Date.now(); setPaused(false); }}
			style={{ pointerEvents: 'auto', position: 'relative', overflow: 'hidden', display: 'flex', gap: 12, alignItems: 'flex-start', width: 'min(420px, calc(100vw - 24px))', padding: '12px 14px 14px 16px', borderRadius: 14, background: s.bg, border: `1px solid ${s.bd}`, boxShadow: '0 12px 32px rgba(17,24,39,.18)', animation: reduced() ? 'none' : 'afsToastIn .28s cubic-bezier(.2,.9,.3,1.2)' }}
		>
			<span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, background: s.c }} />
			<span style={{ flex: '0 0 auto', position: 'relative', width: 38, height: 38, borderRadius: '50%', background: '#fff', border: `2px solid ${s.bd}`, display: 'grid', placeItems: 'center' }}>
				<img src={LOGO} alt="" width={22} height={22} style={{ objectFit: 'contain' }} />
				<span style={{ position: 'absolute', right: -4, bottom: -4, width: 17, height: 17, borderRadius: '50%', background: s.c, display: 'grid', placeItems: 'center' }}>
					{t.type === 'loading' ? (
						<span style={{ width: 9, height: 9, border: '2px solid #fff', borderTopColor: 'transparent', borderRadius: '50%', animation: 'afsToastSpin .8s linear infinite' }} />
					) : (
						<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d={s.icon} /></svg>
					)}
				</span>
			</span>
			<div style={{ flex: 1, minWidth: 0 }}>
				<div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: s.c }}>
					{s.word}{t.count > 1 ? ` · ×${t.count}` : ''}
				</div>
				<div style={{ fontSize: 14, fontWeight: 700, color: '#111827', lineHeight: 1.35, overflowWrap: 'anywhere' }}>{t.title}</div>
				{t.hint ? <div style={{ fontSize: 12.5, color: '#4b5563', marginTop: 2, lineHeight: 1.35 }}>{t.hint}</div> : null}
				{t.action ? (
					<button type="button" onClick={() => { t.action.onClick?.(); dismissToast(t.id); }} style={{ marginTop: 6, padding: 0, border: 0, background: 'none', color: s.c, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
						{t.action.label}
					</button>
				) : null}
			</div>
			<button type="button" aria-label="Close notification" onClick={() => dismissToast(t.id)} style={{ flex: '0 0 auto', border: 0, background: 'none', color: '#6b7280', fontSize: 20, lineHeight: 1, cursor: 'pointer', padding: 2 }}>×</button>
			{t.duration ? <span style={{ position: 'absolute', left: 0, bottom: 0, height: 3, width: `${pct}%`, background: s.c, opacity: 0.55, transition: 'width .1s linear' }} /> : null}
		</div>
	);
}

const POS = {
	'top-center': { top: 14, left: 0, right: 0, alignItems: 'center' },
	'bottom-center': { bottom: 14, left: 0, right: 0, alignItems: 'center', flexDirection: 'column-reverse' },
	'top-right': { top: 14, right: 12, alignItems: 'flex-end' },
	'top-left': { top: 14, left: 12, alignItems: 'flex-start' },
	'bottom-right': { bottom: 14, right: 12, alignItems: 'flex-end', flexDirection: 'column-reverse' },
	'bottom-left': { bottom: 14, left: 12, alignItems: 'flex-start', flexDirection: 'column-reverse' }
};

/**
 * Mount once at the app root. Rendered into the browser top layer (popover="manual") so it sits above every MUI modal and drawer;
 * older browsers fall back to the highest z-index. Only the toasts take clicks; the page under them stays usable.
 */
export default function ToastHost() {
	const { visible } = useSyncExternalStore(subscribe, getState, getState);
	const ref = useRef(null);

	useEffect(() => {
		const el = ref.current;
		if (!el || typeof el.showPopover !== 'function') return;
		try {
			if (visible.length && !el.matches(':popover-open')) el.showPopover();
			if (!visible.length && el.matches(':popover-open')) el.hidePopover();
		} catch (e) {
			/* old engine: the z-index fallback still shows it */
		}
	}, [visible.length]);

	const groups = Object.keys(POS).map((p) => [p, visible.filter((t) => t.position === p)]).filter(([, l]) => l.length);

	return createPortal(
		<div ref={ref} popover="manual" aria-live="polite" style={{ position: 'fixed', inset: 0, margin: 0, padding: 0, border: 0, background: 'transparent', overflow: 'visible', pointerEvents: 'none', zIndex: 2147483647, display: visible.length ? 'block' : 'none' }}>
			<style>{'@keyframes afsToastIn{from{opacity:0;transform:translateY(-14px) scale(.96)}to{opacity:1;transform:none}}@keyframes afsToastSpin{to{transform:rotate(360deg)}}'}</style>
			{groups.map(([p, list]) => (
				<div key={p} style={{ position: 'fixed', display: 'flex', flexDirection: 'column', gap: 10, pointerEvents: 'none', ...POS[p] }}>
					{list.map((t) => <Toast key={t.id} t={t} />)}
				</div>
			))}
		</div>,
		document.body
	);
}
