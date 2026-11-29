import Typography from '@mui/material/Typography';
import usePlatformStats from 'src/app/configs/data/server-calls/platformstats/usePlatformStats';

const LABELS = { customers: 'Customers', merchants: 'Merchants', products: 'Products' };

/** A figure is shown only once it is large enough to mean something to a visitor. */
const MIN_SHOWN = 100;

/**
 * Renders the real platform figures. `keys` picks which ones to show. Figures that are null or below MIN_SHOWN are
 * hidden, and the whole strip is hidden when none remain.
 */
function PlatformStatsStrip({ keys = ['customers', 'merchants', 'products'], className = '', valueSx, labelSx }) {
	const { data } = usePlatformStats();
	const stats = keys
		.map((k) => ({ label: LABELS[k], value: data?.[k] }))
		.filter((s) => Number.isInteger(s.value) && s.value >= MIN_SHOWN);

	if (!stats.length) return null;

	return (
		<div className={className}>
			{stats.map((s) => (
				<div
					key={s.label}
					className="text-center"
				>
					<Typography sx={valueSx}>{s.value.toLocaleString('en-NG')}</Typography>
					<Typography sx={labelSx}>{s.label}</Typography>
				</div>
			))}
		</div>
	);
}

export default PlatformStatsStrip;
