/**
 * Parses a date input and normalizes it to midnight UTC (00:00:00.000Z).
 * Returns null if the input is not a valid calendar date.
 */
const parseMidnightUTC = (value) => {
  if (!value) return null;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (ymdMatch) {
      const parsed = new Date(`${trimmed}T00:00:00.000Z`);
      if (
        Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== trimmed
      ) {
        return null;
      }
      return parsed;
    }
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate()
    )
  );
};

/**
 * Returns today's date normalized to midnight UTC.
 */
const getTodayMidnightUTC = () => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
};

module.exports = {
  parseMidnightUTC,
  getTodayMidnightUTC,
};
