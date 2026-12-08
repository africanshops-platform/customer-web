import { useLayoutEffect, useRef, useState } from 'react';
import './directory.css';

/** The platform tab switch (docs/design-system/tab-switch.md). `options` is [{ key, label, count? }]. */
export default function PillSwitch({ options, value, onChange }) {
	const refs = useRef({});
	const [knob, setKnob] = useState({ left: 3, width: 0 });
	const sizes = options.map((o) => `${o.key}${o.count}`).join();

	useLayoutEffect(() => {
		const el = refs.current[value];
		if (el) setKnob({ left: el.offsetLeft, width: el.offsetWidth });
	}, [value, sizes]);

	return (
		<div role="tablist" className="afd-switch">
			<span aria-hidden className="afd-knob" style={{ left: knob.left, width: knob.width }} />
			{options.map((o) => (
				<button
					key={o.key}
					ref={(el) => {
						refs.current[o.key] = el;
					}}
					type="button"
					role="tab"
					aria-selected={o.key === value}
					onClick={() => onChange(o.key)}
				>
					{o.label}
					{o.count != null && <em>{o.count}</em>}
				</button>
			))}
		</div>
	);
}
