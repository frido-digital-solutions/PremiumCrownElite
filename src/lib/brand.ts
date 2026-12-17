/**
 * Year the house was established. Shown in the footer as a range
 * ("2009 – 2026") and in the hero seal. Administrators can override it with
 * the `company_established_year` setting.
 */
export const DEFAULT_ESTABLISHED_YEAR = 2009;

export function normaliseYear(value: unknown): number {
  const year = Number(value);
  const current = new Date().getFullYear();
  return Number.isInteger(year) && year >= 1900 && year <= current
    ? year
    : DEFAULT_ESTABLISHED_YEAR;
}

/** "2009 – 2026", or just the year when it is the current one. */
export function formatYearRange(established: number): string {
  const current = new Date().getFullYear();
  return established >= current ? `${current}` : `${established} \u2013 ${current}`;
}
