import type { DashboardPeriod } from '@/stores/ui.store';

export function getDashboardPeriodRange(
  period: DashboardPeriod,
  referenceDate: Date = new Date(),
): { start: Date; end: Date } {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const day = referenceDate.getDate();

  switch (period) {
    case 'TODAY': {
      const start = new Date(year, month, day, 0, 0, 0, 0);
      const end = new Date(year, month, day, 23, 59, 59, 999);
      return { start, end };
    }
    case 'THIS_WEEK': {
      // Monday-start week matching standard ledger calendars
      const dayOfWeek = referenceDate.getDay(); // 0 = Sun, 1 = Mon, ...
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const start = new Date(year, month, day + diffToMonday, 0, 0, 0, 0);
      const end = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + 6,
        23,
        59,
        59,
        999,
      );
      return { start, end };
    }
    case 'LAST_MONTH': {
      const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
      const end = new Date(year, month, 0, 23, 59, 59, 999);
      return { start, end };
    }
    case 'THIS_YEAR': {
      const start = new Date(year, 0, 1, 0, 0, 0, 0);
      const end = new Date(year, 11, 31, 23, 59, 59, 999);
      return { start, end };
    }
    case 'THIS_MONTH':
    default: {
      const start = new Date(year, month, 1, 0, 0, 0, 0);
      const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
      return { start, end };
    }
  }
}

export function isDateInDashboardPeriod(
  isoDate: string,
  period: DashboardPeriod,
  referenceDate: Date = new Date(),
): boolean {
  if (!isoDate) return false;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  const { start, end } = getDashboardPeriodRange(period, referenceDate);
  return parsed.getTime() >= start.getTime() && parsed.getTime() <= end.getTime();
}
