import { act, fireEvent, render, screen } from '@testing-library/react';
import ContactValue from '../ContactValue';

const mockReveal = jest.fn();
jest.mock('app/configs/data/client/RepositoryAuthClient', () => ({ AuthApi: () => ({ post: (url, body) => mockReveal(body) }) }));

const buyer = { phone: '*****983', phoneReveal: 'tok', email: 'shop@mail.com' };
const flush = () => act(async () => {});

describe('ContactValue', () => {
	beforeEach(() => {
		mockReveal.mockReset();
		mockReveal.mockResolvedValue({ data: { value: '08031234983', showForSeconds: 60 } });
		jest.useFakeTimers();
	});
	afterEach(() => jest.useRealTimers());

	it('shows a full value as it is, and the fallback when there is none', () => {
		const { container } = render(
			<>
				<ContactValue of={buyer} field="email" />
				<ContactValue of={{}} field="phone" fallback="N/A" />
			</>
		);
		expect(container.textContent).toBe('shop@mail.comN/A');
		expect(screen.queryByRole('button')).toBeNull();
	});

	it('asks first, shows the value, and closes it after a minute without opening the row', async () => {
		const row = jest.fn();
		render(
			<div onClick={row}>
				<ContactValue of={buyer} field="phone" who="Ada" />
			</div>
		);
		fireEvent.click(screen.getByRole('button', { name: 'Show phone of Ada' }));
		expect(mockReveal).not.toHaveBeenCalled();
		fireEvent.click(screen.getByText('Yes, show it for 1 minute'));
		await flush();
		expect(mockReveal).toHaveBeenCalledWith({ token: 'tok', screen: '/' });
		expect(screen.getByText('08031234983')).toBeTruthy();
		act(() => jest.advanceTimersByTime(61000));
		act(() => jest.advanceTimersByTime(1000));
		expect(screen.queryByText('08031234983')).toBeNull();
		expect(row).not.toHaveBeenCalled();
	});

	it('says why when the value cannot be shown', async () => {
		mockReveal.mockRejectedValue({ response: { data: { message: 'Try again later.' } } });
		render(<ContactValue of={buyer} field="phone" />);
		fireEvent.click(screen.getByRole('button', { name: 'Show phone' }));
		fireEvent.click(screen.getByText('Yes, show it for 1 minute'));
		await flush();
		expect(screen.getByRole('alert').textContent).toBe('Try again later.');
	});

	it('covers your own detail on screen and shows it without asking the server', async () => {
		render(<ContactValue of={{ email: 'ninoferazi@mail.com' }} field="email" own />);
		expect(document.body.textContent).toContain('*****azi@mail.com');
		fireEvent.click(screen.getByRole('button', { name: 'Show email' }));
		fireEvent.click(screen.getByText('Yes, show it for 1 minute'));
		expect(screen.getByText('ninoferazi@mail.com')).toBeTruthy();
		expect(mockReveal).not.toHaveBeenCalled();
	});
});
