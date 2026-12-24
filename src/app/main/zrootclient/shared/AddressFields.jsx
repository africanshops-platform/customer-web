import { useEffect, useRef, useState } from 'react';
import { TextField } from '@mui/material';
import { addressProblems, composeAddress, parseAddress } from './address';

/**
 * reg-204 (approved 11 Dec, drawing "Delivery address: house number, street, city"): the delivery address as House / plot no., Street, City or area and an optional
 * Landmark, with the line the rider will get shown underneath. The form still holds ONE line (`value`); this joins the fields into it on every change and reads
 * a line that arrives from outside (a saved address, a map pick, an older one-line address) back into the fields.
 */
export default function AddressFields({ value, onChange, disabled = false, idPrefix = 'address', showAll = false, withLandmark = true }) {
	const [parts, setParts] = useState(() => parseAddress(value));
	const [touched, setTouched] = useState({});
	const last = useRef(composeAddress(parts));

	// A line set from outside (picked saved address, current location, cleared form) replaces the fields; our own edits do not loop back.
	useEffect(() => {
		if ((value ?? '') !== last.current) {
			const next = parseAddress(value);

			last.current = composeAddress(next);
			setParts(next);
			// a saved or located address arrives whole: say at once what it lacks
			if (value) setTouched({ house: true, street: true, city: true });
		}
	}, [value]);

	const problems = addressProblems(parts);
	// a box is also marked once a later one has been left, so a skipped house number does not stay silent
	const order = ['house', 'street', 'city', 'landmark'];
	const shown = (k) => (showAll || order.slice(order.indexOf(k)).some((later) => touched[later])) && problems[k];
	const set = (k) => (e) => {
		const next = { ...parts, [k]: e.target.value };
		const line = composeAddress(next);

		last.current = line;
		setParts(next);
		onChange(line);
	};
	const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));
	const field = (k, label, extra = {}) => (
		<TextField
			id={`${idPrefix}-${k}`}
			label={label}
			value={parts[k]}
			onChange={set(k)}
			onBlur={blur(k)}
			error={Boolean(shown(k))}
			helperText={extra.below ? undefined : shown(k) || extra.hint || ' '}
			disabled={disabled}
			variant="outlined"
			fullWidth
			size="small"
			required={extra.required !== false}
			placeholder={extra.placeholder}
			inputProps={{ maxLength: extra.max ?? 120, 'data-testid': `${idPrefix}-${k}` }}
		/>
	);
	const line = composeAddress(parts);

	return (
		<div className="flex flex-col gap-1" data-testid={`${idPrefix}-fields`}>
			<div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-3">
				{field('house', 'House / plot no.', { placeholder: 'e.g. 12 or Plot 7B', max: 30, below: true })}
				{field('street', 'Street', { placeholder: 'e.g. Demo Street', below: true })}
			</div>
			{/* The narrow house column cannot hold its message, so house and street say what is wrong on one line under the pair */}
			<p className="text-xs" style={{ color: '#d32f2f', minHeight: 18, margin: '0 14px' }} data-testid={`${idPrefix}-pair-error`}>
				{shown('house') || shown('street') || ' '}
			</p>
			{field('city', 'City or area', { placeholder: 'e.g. Garki, Abuja' })}
			{withLandmark && field('landmark', 'Landmark (optional)', { required: false, placeholder: 'e.g. opposite the filling station', hint: 'Helps the rider find you faster', max: 80 })}
			<div className="rounded-xl px-3 py-2 text-sm" style={{ border: '1.5px dashed #f97316', background: '#fff7ed' }} data-testid={`${idPrefix}-preview`}>
				<b style={{ display: 'block', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#ea580c' }}>The rider will get</b>
				{line ? <span>{line}</span> : <span style={{ color: '#a39a8c' }}>Fill in the fields above</span>}
			</div>
		</div>
	);
}
