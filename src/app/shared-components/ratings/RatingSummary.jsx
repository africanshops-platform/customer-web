import Rating from '@mui/material/Rating';
import Typography from '@mui/material/Typography';

/** True only when at least one real review stands behind the score. */
export const hasRealRating = (rating, count) => Number(rating) > 0 && Number(count) > 0;

/**
 * Stars, score and review count, from real reviews only. With none it says so: a listing never gets an invented score.
 */
function RatingSummary({ rating, count, size = 'medium', className = '' }) {
	if (!hasRealRating(rating, count)) {
		return (
			<Typography
				variant="body2"
				className={`text-gray-500 ${className}`}
			>
				No reviews yet
			</Typography>
		);
	}

	const score = Math.round(Number(rating) * 10) / 10;

	return (
		<div className={`flex items-center gap-2 ${className}`}>
			<Rating
				value={score}
				precision={0.5}
				size={size}
				readOnly
			/>
			<Typography
				variant="body2"
				className="text-gray-700 font-medium"
			>
				{score} out of 5
			</Typography>
			<Typography
				variant="body2"
				className="text-gray-500"
			>
				({count} review{Number(count) === 1 ? '' : 's'})
			</Typography>
		</div>
	);
}

export default RatingSummary;
