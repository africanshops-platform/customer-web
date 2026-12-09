import { maxGuests, clampGuests, guestsLabel } from '../stayGuests';

describe('stayGuests (reg-199)', () => {
  it('a room holds at most 2, even in a bigger listing; a smaller listing caps it lower', () => {
    expect(maxGuests(true, 6)).toBe(2);
    expect(maxGuests(true, 1)).toBe(1);
    expect(maxGuests(true, undefined)).toBe(2);
  });
  it('a whole property uses the listing capacity, with a sensible limit when none is set', () => {
    expect(maxGuests(false, 6)).toBe(6);
    expect(maxGuests(false, null)).toBe(10);
  });
  it('clamps to a whole number between 1 and the maximum', () => {
    expect(clampGuests(0, 4)).toBe(1);
    expect(clampGuests(9, 4)).toBe(4);
    expect(clampGuests('2.7', 4)).toBe(2);
    expect(clampGuests('abc', 4)).toBe(1);
  });
  it('labels singular, plural and old reservations', () => {
    expect(guestsLabel(1)).toBe('1 guest');
    expect(guestsLabel(3)).toBe('3 guests');
    expect(guestsLabel(undefined)).toBe('');
    expect(guestsLabel(0)).toBe('');
  });
});
