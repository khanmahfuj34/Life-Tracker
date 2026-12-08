import { isDateInDashboardPeriod } from '../period-filter';

describe('isDateInDashboardPeriod', () => {
  // Wednesday, April 15, 2026
  const ref = new Date(2026, 3, 15, 14, 30, 0);

  it('filters TODAY strictly to the current local calendar day', () => {
    expect(isDateInDashboardPeriod(new Date(2026, 3, 15, 9, 0, 0).toISOString(), 'TODAY', ref)).toBe(
      true,
    );
    expect(
      isDateInDashboardPeriod(new Date(2026, 3, 14, 23, 59, 0).toISOString(), 'TODAY', ref),
    ).toBe(false);
    expect(isDateInDashboardPeriod(new Date(2026, 3, 16, 0, 1, 0).toISOString(), 'TODAY', ref)).toBe(
      false,
    );
  });

  it('filters THIS_WEEK from Monday to Sunday', () => {
    // Mon Apr 13 .. Sun Apr 19, 2026
    expect(
      isDateInDashboardPeriod(new Date(2026, 3, 13, 0, 5, 0).toISOString(), 'THIS_WEEK', ref),
    ).toBe(true);
    expect(
      isDateInDashboardPeriod(new Date(2026, 3, 19, 23, 50, 0).toISOString(), 'THIS_WEEK', ref),
    ).toBe(true);
    expect(
      isDateInDashboardPeriod(new Date(2026, 3, 12, 23, 50, 0).toISOString(), 'THIS_WEEK', ref),
    ).toBe(false);
  });

  it('filters THIS_MONTH and LAST_MONTH including January year rollover', () => {
    expect(
      isDateInDashboardPeriod(new Date(2026, 3, 1, 12, 0, 0).toISOString(), 'THIS_MONTH', ref),
    ).toBe(true);
    expect(
      isDateInDashboardPeriod(new Date(2026, 2, 31, 12, 0, 0).toISOString(), 'THIS_MONTH', ref),
    ).toBe(false);
    expect(
      isDateInDashboardPeriod(new Date(2026, 2, 15, 12, 0, 0).toISOString(), 'LAST_MONTH', ref),
    ).toBe(true);

    // January 10, 2026 -> LAST_MONTH must be December 2025
    const janRef = new Date(2026, 0, 10, 12, 0, 0);
    expect(
      isDateInDashboardPeriod(new Date(2025, 11, 20, 12, 0, 0).toISOString(), 'LAST_MONTH', janRef),
    ).toBe(true);
    expect(
      isDateInDashboardPeriod(new Date(2026, 0, 2, 12, 0, 0).toISOString(), 'LAST_MONTH', janRef),
    ).toBe(false);
  });

  it('filters THIS_YEAR and rejects malformed dates', () => {
    expect(
      isDateInDashboardPeriod(new Date(2026, 0, 1, 0, 0, 0).toISOString(), 'THIS_YEAR', ref),
    ).toBe(true);
    expect(
      isDateInDashboardPeriod(new Date(2025, 11, 31, 23, 59, 0).toISOString(), 'THIS_YEAR', ref),
    ).toBe(false);
    expect(isDateInDashboardPeriod('not-a-date', 'THIS_MONTH', ref)).toBe(false);
    expect(isDateInDashboardPeriod('', 'TODAY', ref)).toBe(false);
  });
});
