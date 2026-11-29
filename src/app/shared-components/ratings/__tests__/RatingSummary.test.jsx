import { render, screen } from '@testing-library/react';
import RatingSummary, { hasRealRating } from '../RatingSummary';

describe('RatingSummary', () => {
	it('shows no score without real reviews', () => {
		[
			[undefined, undefined],
			[4.5, 0],
			[4.5, undefined],
			[0, 12]
		].forEach(([rating, count]) => expect(hasRealRating(rating, count)).toBe(false));
		render(<RatingSummary />);
		expect(screen.getByText('No reviews yet')).toBeTruthy();
		expect(screen.queryByText(/out of 5/)).toBeNull();
	});

	it('shows the real score and count', () => {
		render(
			<RatingSummary
				rating={4.24}
				count={3}
			/>
		);
		expect(screen.getByText('4.2 out of 5')).toBeTruthy();
		expect(screen.getByText('(3 reviews)')).toBeTruthy();
	});

	it('says review, not reviews, for one', () => {
		render(
			<RatingSummary
				rating={5}
				count={1}
			/>
		);
		expect(screen.getByText('(1 review)')).toBeTruthy();
	});
});
