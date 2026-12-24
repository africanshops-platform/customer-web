/** Says why Pay is off. Clicking it marks every missing box. */
export default function StillNeeded({ needs = [], onShow }) {
	if (!needs.length) return null;

	return (
		<button
			type="button"
			onClick={onShow}
			data-testid="still-needed"
			aria-live="polite"
			className="mt-3 w-full rounded-lg px-4 py-2 text-center text-xs font-semibold text-red-700"
			style={{ background: '#fef2f2', border: '1px solid #fecaca' }}
		>
			To pay, add: {needs.join(' · ')}
		</button>
	);
}
