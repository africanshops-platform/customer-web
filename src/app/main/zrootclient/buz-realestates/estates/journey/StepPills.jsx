/** A row of step pills (Sent > Seller reply > Accepted ...): the steps reached are dark, the rest grey, all grey when the thing ended (`dead`). */
export default function StepPills({ steps, step, dead }) {
	return (
		<div className="flex flex-wrap items-center gap-8 mt-12" data-testid="offer-steps">
			{steps.map((s, i) => (
				<div key={s} className="flex items-center gap-8">
					<span
						className="text-12 font-bold rounded-full px-10 py-4"
						style={{ background: !dead && i <= step ? '#0f2a4a' : '#e2e8f0', color: !dead && i <= step ? '#fff' : '#64748b' }}
					>
						{s}
					</span>
					{i < steps.length - 1 && <span style={{ color: '#cbd5e1' }}>›</span>}
				</div>
			))}
		</div>
	);
}
