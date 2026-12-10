import { useSyncExternalStore } from 'react';
import { Dialog } from '@mui/material';
import { answerConfirm, getState, subscribe } from './confirmStore';

/** The same shades and marks as the toast, so a confirmation reads as its bigger sibling. Never colour alone: mark and word too. */
const SHADES = {
	danger: { c: '#b91c1c', bg: '#fef2f2', bd: '#fecaca', word: 'Please confirm', icon: 'M12 8v5M12 16v.01' },
	warning: { c: '#b45309', bg: '#fffbeb', bd: '#fde68a', word: 'Careful', icon: 'M12 8v5M12 16v.01' },
	info: { c: '#c2410c', bg: '#fff7ed', bd: '#fed7aa', word: 'Please confirm', icon: 'M9.5 9a2.5 2.5 0 114 2c-1 .8-1.5 1.2-1.5 2.5M12 17v.01' }
};
const LOGO = 'assets/images/afslogo/afslogo.png';

/**
 * Mount once at the app root, next to <ToastHost />. Built on a MUI Dialog (not a bare overlay) so it stacks above any other open modal
 * and keeps keyboard focus: Escape cancels, the confirm button takes focus.
 */
export default function ConfirmHost() {
	const { current: c } = useSyncExternalStore(subscribe, getState, getState);
	if (!c) return null;
	const s = SHADES[c.tone] || SHADES.info;

	return (
		<Dialog
			open
			onClose={() => answerConfirm(false)}
			aria-labelledby="afs-confirm-title"
			aria-describedby={c.message ? 'afs-confirm-message' : undefined}
			PaperProps={{ sx: { borderRadius: '20px', overflow: 'hidden', position: 'relative', width: 'min(440px, calc(100vw - 32px))', border: `1px solid ${s.bd}` } }}
			sx={{ zIndex: 2000 }}
		>
			<div style={{ position: 'relative', padding: '20px 20px 18px 26px' }} role="alertdialog">
				<span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 6, background: s.c }} />
				<div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
					<span style={{ flex: '0 0 auto', position: 'relative', width: 44, height: 44, borderRadius: '50%', background: s.bg, border: `2px solid ${s.bd}`, display: 'grid', placeItems: 'center' }}>
						<img src={LOGO} alt="" width={26} height={26} style={{ objectFit: 'contain' }} />
						<span style={{ position: 'absolute', right: -4, bottom: -4, width: 19, height: 19, borderRadius: '50%', background: s.c, display: 'grid', placeItems: 'center' }}>
							<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d={s.icon} /></svg>
						</span>
					</span>
					<div style={{ flex: 1, minWidth: 0 }}>
						<div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: s.c }}>{s.word}</div>
						<div id="afs-confirm-title" style={{ fontSize: 17, fontWeight: 800, color: '#111827', lineHeight: 1.35, marginTop: 2 }}>{c.title}</div>
						{c.message ? <div id="afs-confirm-message" style={{ fontSize: 14, color: '#4b5563', marginTop: 6, lineHeight: 1.45, whiteSpace: 'pre-line' }}>{c.message}</div> : null}
					</div>
				</div>
				<div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
					<button type="button" onClick={() => answerConfirm(false)} style={{ flex: 1, padding: '11px 0', borderRadius: 12, border: 0, background: '#f3f4f6', color: '#374151', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
						{c.cancelText || 'Cancel'}
					</button>
					<button type="button" autoFocus onClick={() => answerConfirm(true)} style={{ flex: 1, padding: '11px 0', borderRadius: 12, border: 0, background: s.c, color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>
						{c.confirmText || 'Confirm'}
					</button>
				</div>
			</div>
		</Dialog>
	);
}
