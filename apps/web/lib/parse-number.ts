/**
 * Parse what people actually type into numeric fields.
 *
 * `Number("5%")` and `Number("4,5")` are NaN, and NaN serialises to JSON as
 * null — so a commission typed as "5%" reached the API as null and came back
 * as three stacked validator errors ("must be a number… not less than 0… not
 * greater than 100"), which is the server shouting about a client-side
 * parsing gap. Tolerate the obvious human forms here instead: strip the %,
 * accept a comma decimal, trim currency-style thousands separators, and
 * read "120k" and "1.5m".
 *
 * Returns undefined for anything that still is not a number, so callers can
 * disable the submit rather than send garbage.
 */
export function parseHumanNumber(raw: string): number | undefined {
  const short = /^(.*\d)\s*([km])$/i.exec(raw.trim());
  const cleaned = (short ? short[1] : raw)
    .trim()
    .replace(/%$/, '')
    // "4,5" is a comma decimal. Three digits after the comma are thousands:
    // a rent typed as "85,000" must never become 85.
    .replace(/^(\d+),(\d{1,2})$/, '$1.$2')
    .replace(/[,\s]/g, '');
  if (cleaned === '') return undefined;
  const n = Number(cleaned) * (short ? (short[2].toLowerCase() === 'k' ? 1_000 : 1_000_000) : 1);
  return Number.isFinite(n) ? n : undefined;
}
