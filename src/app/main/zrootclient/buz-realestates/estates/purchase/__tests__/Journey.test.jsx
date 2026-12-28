/* eslint-env jest */
import { render, screen } from '@testing-library/react';
import { Journey } from '../PurchaseRoom';

test('documents asked for again: that step is not ticked', () => {
	render(<Journey index={4} documentsAgain />);
	expect(screen.getByText('Documents').textContent).toBe('2Documents');
	expect(screen.getByText('Transfer').textContent).toBe('✓Transfer');
});

test('otherwise it is ticked', () => {
	render(<Journey index={4} />);
	expect(screen.getByText('Documents').textContent).toBe('✓Documents');
});
