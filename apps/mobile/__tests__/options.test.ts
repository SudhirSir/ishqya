import { calculateAgeFromBirthYear, isValidUsername } from '@/constants/options';

describe('options helpers', () => {
  it('calculates age from valid birth year', () => {
    const currentYear = new Date().getFullYear();
    expect(calculateAgeFromBirthYear(String(currentYear - 25))).toBe(25);
    expect(calculateAgeFromBirthYear(String(currentYear - 17))).toBe(17);
  });

  it('returns null for invalid birth year', () => {
    expect(calculateAgeFromBirthYear('')).toBeNull();
    expect(calculateAgeFromBirthYear('1800')).toBeNull();
    expect(calculateAgeFromBirthYear('2999')).toBeNull();
  });

  it('validates usernames strictly', () => {
    expect(isValidUsername('aarav_99')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('Aarav')).toBe(false);
    expect(isValidUsername('aarav-99')).toBe(false);
  });
});
