import { Drawer } from '@mui/material';
import PendingButton from 'app/shared-components/loading/PendingButton';

/** The short side panel of drawing screen 8: one decision at a time, over the property page. */
export default function SidePanel({ open, onClose, title, children }) {
	return (
		<Drawer anchor="right" open={open} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, p: 3 } }}>
			<div className="flex items-center justify-between mb-16">
				<div className="text-22 font-extrabold">{title}</div>
				<button type="button" onClick={onClose} aria-label="Close" className="text-24" style={{ lineHeight: 1 }}>
					×
				</button>
			</div>
			{children}
		</Drawer>
	);
}

export const fieldStyle = { width: '100%', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 12px', fontSize: 14, background: '#fff', marginTop: 8 };

export const chipStyle = (on) => ({
	background: on ? '#fff7ed' : '#fff',
	color: on ? '#c2410c' : '#334155',
	border: `1px solid ${on ? '#fb923c' : '#e2e8f0'}`,
	borderRadius: 999,
	padding: '8px 14px',
	fontSize: 14,
	fontWeight: 700
});

export const primaryButton = (busy) => ({
	background: 'linear-gradient(135deg,#fb923c,#ea580c)',
	color: '#fff',
	border: 0,
	borderRadius: 999,
	padding: '12px 20px',
	fontWeight: 800,
	width: '100%',
	marginTop: 16,
	opacity: busy ? 0.7 : 1
});

/** The orange action button of every estate panel. While the request runs it shows the platform's small spinner (PendingButton) and cannot be pressed twice. */
export function ActionButton({ pending, pendingLabel = 'Sending', disabled, onClick, compact, gap, children }) {
	return (
		<PendingButton
			variant="contained"
			pending={pending}
			pendingLabel={pendingLabel}
			disabled={disabled}
			onClick={onClick}
			sx={{
				...primaryButton(false),
				...(compact && { marginTop: 0, padding: '8px 20px' }),
				...(gap !== undefined && { marginTop: gap }), // in MUI spacing units (2 = 16px); unset keeps the old spacing
				textTransform: 'none',
				fontSize: 15,
				'&:hover': { background: 'linear-gradient(135deg,#fb923c,#ea580c)' },
				'&.Mui-disabled': { color: '#fff', opacity: 0.6 },
				'& .MuiButton-startIcon span': { borderColor: 'rgba(255,255,255,0.4)', borderTopColor: '#fff' }
			}}
		>
			{children}
		</PendingButton>
	);
}
