import { useRef } from 'react';

/**
 * Six separate PIN boxes (founder, 8 Dec): masked, one digit each, moves forward as you type, Backspace steps back, a pasted PIN fills all six,
 * arrow keys move. Value is a plain digit string in/out, so callers keep the same `pin` state as before.
 */
export default function PinBoxes({ value, onChange, length = 6, label = 'Transaction PIN', disabled = false, border = '#e5e7eb', accent = '#ea580c', dark = false }) {
	const refs = useRef([]);
	const digits = Array.from({ length }, (_, i) => value[i] ?? '');
	const focus = (i) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();
	const set = (next) => onChange(next.replace(/\D/g, '').slice(0, length));

	return (
		<div role="group" aria-label={label} style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
			{digits.map((d, i) => (
				<input
					key={i}
					ref={(el) => { refs.current[i] = el; }}
					aria-label={`${label} digit ${i + 1}`}
					type="password"
					inputMode="numeric"
					autoComplete="off"
					maxLength={1}
					disabled={disabled}
					value={d}
					onFocus={(e) => e.target.select()}
					onChange={(e) => {
						const v = e.target.value.replace(/\D/g, '');
						if (!v) return;
						set(value.slice(0, i) + v[v.length - 1] + value.slice(i + 1));
						focus(i + 1);
					}}
					onKeyDown={(e) => {
						if (e.key === 'Backspace') {
							e.preventDefault();
							if (value[i]) set(value.slice(0, i) + value.slice(i + 1));
							else { set(value.slice(0, Math.max(0, i - 1)) + value.slice(i)); focus(i - 1); }
						} else if (e.key === 'ArrowLeft') focus(i - 1);
						else if (e.key === 'ArrowRight') focus(i + 1);
					}}
					onPaste={(e) => {
						e.preventDefault();
						const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
						set(t);
						focus(t.length >= length ? length - 1 : t.length);
					}}
					style={{ flex: '1 1 0', minWidth: 0, height: 52, textAlign: 'center', fontSize: 22, fontWeight: 700, borderRadius: 12, border: `1.5px solid ${d ? accent : border}`, background: dark ? 'rgba(255,255,255,.12)' : '#fff', color: dark ? '#fff' : undefined, boxSizing: 'border-box', outline: 'none' }}
				/>
			))}
		</div>
	);
}
