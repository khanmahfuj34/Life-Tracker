import { CategoryType } from './enums';

export const DEFAULT_CURRENCY = 'BDT' as const;
export const CURRENCY_SYMBOL = '৳' as const;
export const MINOR_UNITS_PER_MAJOR = 100n;
export const DEFAULT_TIMEZONE = 'Asia/Dhaka' as const;
export const API_VERSION = 'v1' as const;
export const REFRESH_TOKEN_COOKIE_NAME = 'lt_refresh_token' as const;

export const BUDGET_ALERT_THRESHOLDS = [70, 90, 100] as const;

export interface DefaultCategorySeed {
  readonly name: string;
  readonly type: CategoryType;
  readonly icon: string;
  readonly color: string;
}

export const DEFAULT_EXPENSE_CATEGORIES: readonly DefaultCategorySeed[] = [
  { name: 'Food', type: CategoryType.EXPENSE, icon: 'utensils', color: '#f97316' },
  { name: 'Transport', type: CategoryType.EXPENSE, icon: 'car', color: '#3b82f6' },
  { name: 'Shopping', type: CategoryType.EXPENSE, icon: 'shopping-bag', color: '#ec4899' },
  { name: 'Housing', type: CategoryType.EXPENSE, icon: 'home', color: '#8b5cf6' },
  { name: 'Health', type: CategoryType.EXPENSE, icon: 'heart-pulse', color: '#ef4444' },
  { name: 'Education', type: CategoryType.EXPENSE, icon: 'graduation-cap', color: '#06b6d4' },
  { name: 'Entertainment', type: CategoryType.EXPENSE, icon: 'film', color: '#a855f7' },
  { name: 'Utilities', type: CategoryType.EXPENSE, icon: 'zap', color: '#eab308' },
  { name: 'Personal Care', type: CategoryType.EXPENSE, icon: 'sparkles', color: '#14b8a6' },
  { name: 'Others', type: CategoryType.EXPENSE, icon: 'ellipsis', color: '#64748b' },
] as const;

export const DEFAULT_INCOME_CATEGORIES: readonly DefaultCategorySeed[] = [
  { name: 'Salary', type: CategoryType.INCOME, icon: 'briefcase', color: '#10b981' },
  { name: 'Freelancing', type: CategoryType.INCOME, icon: 'laptop', color: '#0ea5e9' },
  { name: 'Business', type: CategoryType.INCOME, icon: 'store', color: '#22c55e' },
  { name: 'Investment', type: CategoryType.INCOME, icon: 'trending-up', color: '#6366f1' },
  { name: 'Gift', type: CategoryType.INCOME, icon: 'gift', color: '#f43f5e' },
  { name: 'Other', type: CategoryType.INCOME, icon: 'plus-circle', color: '#64748b' },
] as const;
