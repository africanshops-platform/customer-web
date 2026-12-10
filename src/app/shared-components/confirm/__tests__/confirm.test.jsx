/* eslint-env jest */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { confirm, ConfirmHost } from '..';
import { resetForTests } from '../confirmStore';

describe('confirm card (web)', () => {
	beforeEach(() => resetForTests());

	it('shows nothing until asked', () => {
		render(<ConfirmHost />);
		expect(screen.queryByText('Cancel')).toBeNull();
	});

	it('shows the title, message and custom words, and answers true on the confirm button', async () => {
		render(<ConfirmHost />);
		let result;
		act(() => {
			result = confirm({ title: 'Remove it?', message: 'Gone for good.', confirmText: 'Remove', tone: 'danger' });
		});
		expect(screen.getByText('Remove it?')).toBeTruthy();
		expect(screen.getByText('Gone for good.')).toBeTruthy();
		fireEvent.click(screen.getByText('Remove'));
		await expect(result).resolves.toBe(true);
	});

	it('answers false on Cancel and on Escape', async () => {
		render(<ConfirmHost />);
		let a;
		act(() => {
			a = confirm({ title: 'Sure?' });
		});
		fireEvent.click(screen.getByText('Cancel'));
		await expect(a).resolves.toBe(false);
		let b;
		act(() => {
			b = confirm({ title: 'Again?' });
		});
		fireEvent.keyDown(screen.getByText('Again?'), { key: 'Escape' });
		await expect(b).resolves.toBe(false);
	});

	it('a second ask waits for the first', async () => {
		render(<ConfirmHost />);
		let a;
		let b;
		act(() => {
			a = confirm({ title: 'First' });
			b = confirm({ title: 'Second' });
		});
		expect(screen.getByText('First')).toBeTruthy();
		expect(screen.queryByText('Second')).toBeNull();
		fireEvent.click(screen.getByText('Confirm'));
		await a;
		expect(screen.getByText('Second')).toBeTruthy();
		fireEvent.click(screen.getByText('Cancel'));
		await expect(b).resolves.toBe(false);
	});
});
