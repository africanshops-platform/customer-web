import { render, screen } from '@testing-library/react';
import OrderBorderTracking from '../OrderBorderTracking';

const steps = (cleared) =>
	['Seme / Krake border post', 'Cotonou transit', 'Aflao border post'].map((post, index) => ({
		index,
		post,
		country: 'x',
		status: index < cleared ? 'CLEARED' : 'PENDING',
		clearedAt: index < cleared ? '2026-12-21T10:42:00.000Z' : undefined
	}));

describe('OrderBorderTracking', () => {
	it('shows nothing for a domestic order', () => {
		const { container } = render(<OrderBorderTracking order={{ borderCrossing: [] }} />);
		expect(container.firstChild).toBeNull();
		const none = render(<OrderBorderTracking order={{}} />);
		expect(none.container.firstChild).toBeNull();
	});

	it('draws the corridor, marks cleared posts and says where it is heading', () => {
		render(<OrderBorderTracking order={{ borderCrossing: steps(1), isPacked: true, isShipped: true }} />);
		expect(screen.getByTestId('track-shipped').textContent).toContain('Seme / Krake');
		expect(screen.getByTestId('track-arrived').textContent).not.toContain('Seme');
		expect(screen.getByTestId('border-step-0').textContent).toContain('Cleared');
		expect(screen.getByTestId('border-step-1').textContent).toContain('On its way here');
		expect(screen.getByTestId('border-step-2').textContent).not.toContain('Cleared');
	});

	it('a warehouse order is at the warehouse first and Shipped only once handed to the delivery partner', () => {
		const order = { warehouseRouted: true, isShipped: true, hasArrivedWarehouse: true, fulfillmentStage: 'PACKED', borderCrossing: steps(0) };
		const { rerender } = render(<OrderBorderTracking order={order} />);
		expect(screen.getByTestId('track-arrived').textContent).toContain('market warehouse');
		expect(screen.getByTestId('track-shipped').textContent).toContain('Waiting');
		expect(screen.queryByText('On its way here')).toBeNull();
		rerender(<OrderBorderTracking order={{ ...order, fulfillmentStage: 'HANDED_TO_LOGISTICS' }} />);
		expect(screen.getByTestId('border-step-0').textContent).toContain('On its way here');
	});

	it('offers nothing to press and never names an admin', () => {
		const { container } = render(<OrderBorderTracking order={{ borderCrossing: steps(2) }} />);
		expect(container.querySelector('button')).toBeNull();
		expect(container.textContent).not.toMatch(/admin/i);
	});
});
