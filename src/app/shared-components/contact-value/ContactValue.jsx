import { useEffect, useState } from 'react';
import { Box, ButtonBase, Dialog } from '@mui/material';
import { AuthApi } from 'app/configs/data/client/RepositoryAuthClient';

const revealContact = (body) => AuthApi().post('/privacy/reveal/user', body);

/**
 * One email or phone number (reg-377). The server hides other people's details and sends a token beside each one (`<field>Reveal`); "Show" asks
 * first, records the view and shows the value for one minute. A value that arrives in full (a shop's contact, or hiding switched off) is shown as is.
 * `own`: the signed-in person's own detail, covered on screen only, so nothing is asked of the server.
 */
const HIDDEN = '*****';
const SECONDS = 60;

export const coverOwn = (value = '') => {
	const at = value.lastIndexOf('@');

	if (at < 0) return `${HIDDEN}${value.replace(/\D/g, '').slice(-3)}`;

	return `${HIDDEN}${at > 3 ? value.slice(at - 3, at) : ''}${value.slice(at)}`;
};

const chipSx = {
	display: 'inline-flex',
	alignItems: 'center',
	gap: '9px',
	borderRadius: '14px',
	bgcolor: '#f3f1ec',
	color: '#141a2e',
	p: '6px 8px 6px 12px',
	fontWeight: 700,
	letterSpacing: '.3px',
	whiteSpace: 'nowrap'
};
const goSx = {
	width: '100%',
	p: '14px',
	borderRadius: '16px',
	background: 'linear-gradient(90deg,#ea580c,#f59e0b)',
	color: '#fff',
	fontWeight: 900,
	fontSize: 15
};
const ghostSx = { width: '100%', p: '11px', fontWeight: 800, color: '#6b6f82', mt: '4px', borderRadius: '16px' };

function RevealDialog({ value, token, kind, who, own, onClose }) {
	const [shown, setShown] = useState(null);
	const [left, setLeft] = useState(SECONDS);
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState('');
	const word = kind.toLowerCase();
	const covered = own ? coverOwn(value) : value;

	useEffect(() => {
		if (!shown) return undefined;

		const until = Date.now() + shown.seconds * 1000;
		const timer = setInterval(() => {
			const rest = Math.ceil((until - Date.now()) / 1000);

			if (rest <= 0) onClose();
			else setLeft(rest);
		}, 250);

		return () => clearInterval(timer);
	}, [shown, onClose]);

	const show = async () => {
		if (own) {
			setShown({ value, seconds: SECONDS });
			return;
		}

		setBusy(true);
		setProblem('');

		try {
			const { data } = await revealContact({ token, screen: window.location.pathname });
			setLeft(data.showForSeconds);
			setShown({ value: data.value, seconds: data.showForSeconds });
		} catch (error) {
			setProblem(error?.response?.data?.message || 'This could not be shown. Refresh the page and try again.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<Dialog
			open
			onClose={onClose}
			aria-label={`Show a hidden ${word}`}
			PaperProps={{ sx: { width: '100%', maxWidth: 400, borderRadius: '24px', overflow: 'hidden' } }}
		>
			<Box sx={{ p: '18px 20px', color: '#fff', background: 'linear-gradient(120deg,#141a2e,#33275c)' }}>
				<b>🔒 {own ? `Your ${word}` : who || `Hidden ${word}`}</b>
				<Box sx={{ opacity: 0.8, fontSize: 12.5 }}>
					{kind} {covered}
				</Box>
			</Box>
			<Box sx={{ p: '20px', textAlign: 'center' }}>
				{shown ? (
					<>
						<Box
							sx={{
								width: 66,
								height: 66,
								m: '0 auto 6px',
								borderRadius: '50%',
								display: 'grid',
								placeItems: 'center',
								background: `conic-gradient(#ea580c ${(left / SECONDS) * 100}%, #eceae4 0)`
							}}
						>
							<Box
								sx={{ width: 52, height: 52, borderRadius: '50%', bgcolor: '#fff', color: '#141a2e', display: 'grid', placeItems: 'center', fontWeight: 900 }}
							>
								{left}s
							</Box>
						</Box>
						<Box sx={{ fontSize: 27, fontWeight: 900, my: '6px', wordBreak: 'break-all' }}>{shown.value}</Box>
						<Box sx={{ fontSize: 12.5, opacity: 0.7, mb: 2 }}>Closes by itself.{own ? '' : ' Recorded just now.'}</Box>
						<ButtonBase
							sx={goSx}
							onClick={onClose}
						>
							Close
						</ButtonBase>
					</>
				) : (
					<>
						<Box sx={{ fontSize: 17, fontWeight: 900, mb: 1 }}>Show the full {word}?</Box>
						{!own && (
							<Box sx={{ bgcolor: '#fff7ed', color: '#141a2e', borderRadius: '14px', p: '10px 12px', fontSize: 12.5, textAlign: 'left', mb: 2 }}>
								👁 This view is recorded with your name and the time.
							</Box>
						)}
						{problem && (
							<Box
								role="alert"
								sx={{ color: '#b91c1c', fontSize: 13, mb: 1.5 }}
							>
								{problem}
							</Box>
						)}
						<ButtonBase
							sx={{ ...goSx, opacity: busy ? 0.5 : 1 }}
							disabled={busy}
							onClick={show}
						>
							{busy ? 'One moment…' : 'Yes, show it for 1 minute'}
						</ButtonBase>
						<ButtonBase
							sx={ghostSx}
							onClick={onClose}
						>
							Cancel
						</ButtonBase>
					</>
				)}
			</Box>
		</Dialog>
	);
}

function ContactValue({ of: record, field, who, fallback = '', own = false, plain = false }) {
	const [open, setOpen] = useState(false);
	const [close] = useState(() => () => setOpen(false));
	const value = record?.[field];
	const token = record?.[`${field}Reveal`];
	const kind = /phone/i.test(field) ? 'Phone' : 'Email';

	if (!value) return fallback;

	const hidden = own || String(value).includes(HIDDEN);

	if (!hidden) return value;

	const text = own ? coverOwn(String(value)) : value;

	// Nothing to press: a hidden value with no token, or a place too small for a button.
	if (plain || (!own && !token)) return text;

	return (
		// The pop-up is a child in React even though it is drawn elsewhere: keep its clicks away from a clickable table row.
		<Box
			component="span"
			onClick={(e) => e.stopPropagation()}
		>
			<Box
				component="span"
				sx={chipSx}
			>
				{kind === 'Phone' ? '📞' : '✉️'} {text}
				<ButtonBase
					aria-label={`Show ${kind.toLowerCase()}${who ? ` of ${who}` : ''}`}
					onClick={() => setOpen(true)}
					sx={{ bgcolor: '#141a2e', color: '#fff', borderRadius: '10px', p: '3px 11px', fontSize: 12, fontWeight: 800 }}
				>
					Show
				</ButtonBase>
			</Box>
			{open && (
				<RevealDialog
					value={String(value)}
					token={token}
					kind={kind}
					who={who}
					own={own}
					onClose={close}
				/>
			)}
		</Box>
	);
}

export default ContactValue;
