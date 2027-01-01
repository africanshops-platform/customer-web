import { useState } from 'react';
import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material';
import { useCreateDispute } from 'app/configs/data/server-calls/auth/userapp/a_disputes/useDisputesRepo';
import { toast } from 'app/shared-components/toast';
import { shrinkPhoto } from './shrinkPhoto';

const PROBLEMS = ['Damaged', 'Wrong item', 'Does not work', 'Part missing'];
const MAX_PHOTOS = 4;

function Choice({ label, options, value, onPick }) {
	return (
		<div role="radiogroup" aria-label={label}>
			<Typography className="font-bold">{label}</Typography>
			<div className="flex flex-wrap gap-8 mt-8">
				{options.map((o) => (
					<Chip
						key={o.value}
						role="radio"
						aria-checked={value === o.value}
						label={o.label}
						variant="outlined"
						onClick={() => onPick(o.value)}
						sx={{ fontWeight: 700, borderWidth: 1.5, ...(value === o.value && { borderColor: '#f97316', bgcolor: '#fff7ed', color: '#9a3412' }) }}
					/>
				))}
			</div>
		</div>
	);
}

/** reg-431: a problem with delivered goods: which item, what is wrong, and up to four photos. Mounted only while open. */
export default function ReportGoodsDialog({ orderId, items, deliveryPhotos = [], onClose }) {
	const [itemId, setItemId] = useState(items.length === 1 ? items[0].id : undefined);
	const [problem, setProblem] = useState();
	const [text, setText] = useState('');
	const [photos, setPhotos] = useState([]);
	const create = useCreateDispute();
	const atDelivery = deliveryPhotos.find((p) => p.orderItemId && p.orderItemId === itemId);
	const ready = problem && text.trim() && (itemId || !items.length);

	const addPhotos = async (e) => {
		const files = [...e.target.files].slice(0, MAX_PHOTOS - photos.length);
		e.target.value = '';
		try {
			const added = await Promise.all(files.map((f) => shrinkPhoto(f)));
			setPhotos((old) => [...old, ...added].slice(0, MAX_PHOTOS));
		} catch {
			toast.error('That file could not be read as a photo.');
		}
	};

	const send = () =>
		create.mutate(
			{
				orderId,
				orderType: 'PRODUCT',
				subject: [problem, items.find((i) => i.id === itemId)?.name].filter(Boolean).join(': ').slice(0, 120),
				description: text.trim(),
				orderItemId: itemId,
				photos
			},
			{ onSuccess: onClose }
		);

	return (
		<Dialog open onClose={create.isLoading ? undefined : onClose} fullWidth maxWidth="sm">
			<DialogTitle>Report an issue with this order</DialogTitle>
			<DialogContent className="flex flex-col gap-16">
				{items.length > 0 && <Choice label="Which item?" options={items.map((i) => ({ value: i.id, label: i.name }))} value={itemId} onPick={setItemId} />}
				<Choice label="What is wrong?" options={PROBLEMS.map((p) => ({ value: p, label: p }))} value={problem} onPick={setProblem} />
				<TextField label="Tell us what you see" fullWidth multiline minRows={3} value={text} onChange={(e) => setText(e.target.value)} inputProps={{ maxLength: 2000 }} />
				<div>
					<div className="flex justify-between">
						<Typography className="font-bold">Your photos</Typography>
						<Typography color="text.secondary">{photos.length} of {MAX_PHOTOS}</Typography>
					</div>
					<div className="flex flex-wrap gap-10 mt-8">
						{photos.map((src, i) => (
							<div key={i} className="relative">
								<img src={src} alt={`Yours, ${i + 1}`} style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 12 }} />
								<button
									type="button"
									aria-label={`Remove photo ${i + 1}`}
									onClick={() => setPhotos(photos.filter((_, n) => n !== i))}
									style={{ position: 'absolute', top: 5, right: 5, width: 26, height: 26, borderRadius: 13, background: '#000000a6', color: '#fff', fontWeight: 800 }}
								>
									✕
								</button>
							</div>
						))}
						{photos.length < MAX_PHOTOS && (
							<label className="flex flex-col items-center justify-center cursor-pointer" style={{ width: 96, height: 96, border: '1.5px dashed #f97316', borderRadius: 12, background: '#fff7ed', color: '#c2410c', fontWeight: 800, fontSize: 12 }}>
								<span aria-hidden style={{ fontSize: 20 }}>📷</span>
								Add photo
								<input type="file" accept="image/*" multiple className="sr-only" onChange={addPhotos} />
							</label>
						)}
					</div>
					{atDelivery && (
						<div className="flex items-center gap-10 mt-12 p-8 rounded-lg" style={{ background: '#f9fafb' }}>
							<img src={atDelivery.url} alt="At delivery" style={{ width: 62, height: 46, objectFit: 'cover', borderRadius: 9 }} />
							<Typography variant="body2" color="text.secondary">The photo taken at delivery goes with your report, so we can compare.</Typography>
						</div>
					)}
				</div>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose} disabled={create.isLoading}>Cancel</Button>
				<Button variant="contained" color="secondary" disabled={!ready || create.isLoading} onClick={send}>
					{create.isLoading ? 'Sending…' : 'Send report'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
