export {
  addMinor,
  assertPositiveMinor,
  calculatePercentageBasisPoints,
  formatBdt,
  majorToMinor,
  minorToMajorString,
  parseMinorUnits,
  subtractMinor,
} from '../../shared';

interface BsonLongLike {
  _bsontype?: string;
  toString(): string;
}

function isBsonLong(value: unknown): value is BsonLongLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    '_bsontype' in value &&
    (value as BsonLongLike)._bsontype === 'Long'
  );
}

/**
 * Recursively converts bigint and BSON Long instances to exact decimal strings
 * so JSON serialization never crashes or truncates large Int64 values.
 */
export function serializeBigInts(value: unknown): unknown {
  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (isBsonLong(value)) {
    return value.toString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => serializeBigInts(item));
  }

  if (typeof value === 'object' && value !== null) {
    if ('toJSON' in value && typeof value.toJSON === 'function') {
      const jsonValue = (value as { toJSON: () => unknown }).toJSON();
      if (jsonValue !== value) {
        return serializeBigInts(jsonValue);
      }
    }

    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      result[key] = serializeBigInts(entry);
    }
    return result;
  }

  return value;
}
