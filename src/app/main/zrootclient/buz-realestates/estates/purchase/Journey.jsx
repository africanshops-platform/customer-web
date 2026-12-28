export const STEPS = ['Accepted', 'Documents', 'Transfer', 'We confirm', 'Agreements', 'Handover'];

export function Journey({ index, documentsAgain = false }) {
	return (
		<div className="flex my-16" data-testid="purchase-journey">
			{STEPS.map((label, i) => {
				let colour = '#98a2b3';
				// Asked for again: Documents is the step to do, and nothing after the confirmed money moves on until then.
				const redo = documentsAgain && STEPS[i] === 'Documents';
				const done = i < index && !redo;
				if (done) colour = '#16a34a';
				else if (redo || (i === index && !documentsAgain)) colour = '#ea580c';
				return (
					<div key={label} className="flex-1 min-w-0 text-center text-11 font-extrabold break-words" style={{ color: colour }}>
						<div className="mx-auto mb-4 flex items-center justify-center rounded-full text-white" style={{ width: 26, height: 26, background: colour }}>
							{done ? '✓' : i + 1}
						</div>
						{label}
					</div>
				);
			})}
		</div>
	);
}
