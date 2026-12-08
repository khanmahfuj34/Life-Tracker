import { CURRENCY_SYMBOL, MINOR_UNITS_PER_MAJOR } from './constants';

export const MINOR_UNITS_REGEX = /^-?\d+$/;
export const POSITIVE_MINOR_UNITS_REGEX = /^[1-9]\d*$/;
const MAJOR_DECIMAL_REGEX = /^(-)?(\d+)(?:\.(\d{1,2}))?$/;

/**
 * Parses a decimal integer string or bigint representing minor units (poisha).
 * Rejects floating-point numbers and non-integer inputs.
 */
export function parseMinorUnits(value: string | bigint): bigint {
  if (typeof value === 'bigint') {
    return value;
  }

  const trimmed = value.trim();
  if (!MINOR_UNITS_REGEX.test(trimmed)) {
    throw new Error(`Invalid minor unit amount: "${value}". Expected integer poisha string.`);
  }

  return BigInt(trimmed);
}

/**
 * Ensures an integer minor-unit amount is strictly greater than zero.
 */
export function assertPositiveMinor(value: string | bigint): bigint {
  const minor = parseMinorUnits(value);
  if (minor <= 0n) {
    throw new Error('Amount must be greater than zero.');
  }
  return minor;
}

/**
 * Converts a major BDT decimal string (e.g. "150.50") to integer poisha bigint (15050n)
 * without using IEEE-754 floating-point arithmetic.
 */
export function majorToMinor(majorDecimalString: string): bigint {
  const normalized = majorDecimalString.trim().replace(/,/g, '');
  const match = MAJOR_DECIMAL_REGEX.exec(normalized);
  if (!match) {
    throw new Error(
      `Invalid BDT decimal string: "${majorDecimalString}". Expected up to 2 decimal places.`,
    );
  }

  const isNegative = Boolean(match[1]);
  const wholePart = BigInt(match[2]);
  const fractionPart = (match[3] ?? '').padEnd(2, '0');
  const minorMagnitude = wholePart * MINOR_UNITS_PER_MAJOR + BigInt(fractionPart);

  return isNegative && minorMagnitude !== 0n ? -minorMagnitude : minorMagnitude;
}

/**
 * Converts integer poisha (e.g. 15050n or "-50") to an exact 2-decimal major string ("150.50", "-0.50").
 */
export function minorToMajorString(minor: string | bigint): string {
  const value = parseMinorUnits(minor);
  const isNegative = value < 0n;
  const abs = isNegative ? -value : value;
  const whole = abs / MINOR_UNITS_PER_MAJOR;
  const fraction = (abs % MINOR_UNITS_PER_MAJOR).toString().padStart(2, '0');
  return `${isNegative ? '-' : ''}${whole.toString()}.${fraction}`;
}

/**
 * Formats integer poisha as BDT currency display string, e.g. 1000050n -> "৳10,000.50".
 */
export function formatBdt(minor: string | bigint): string {
  const value = parseMinorUnits(minor);
  const isNegative = value < 0n;
  const abs = isNegative ? -value : value;
  const wholeStr = (abs / MINOR_UNITS_PER_MAJOR).toString();
  const fractionStr = (abs % MINOR_UNITS_PER_MAJOR).toString().padStart(2, '0');
  const groupedWhole = wholeStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return `${isNegative ? '-' : ''}${CURRENCY_SYMBOL}${groupedWhole}.${fractionStr}`;
}

export function addMinor(a: string | bigint, b: string | bigint): bigint {
  return parseMinorUnits(a) + parseMinorUnits(b);
}

export function subtractMinor(a: string | bigint, b: string | bigint): bigint {
  return parseMinorUnits(a) - parseMinorUnits(b);
}

/**
 * Calculates percentage in integer basis points (10000 = 100.00%) using pure bigint math.
 */
export function calculatePercentageBasisPoints(
  numeratorMinor: string | bigint,
  denominatorMinor: string | bigint,
): number {
  const numerator = parseMinorUnits(numeratorMinor);
  const denominator = parseMinorUnits(denominatorMinor);
  if (denominator <= 0n) {
    return 0;
  }
  const basisPoints = (numerator * 10000n) / denominator;
  return Number(basisPoints);
}
