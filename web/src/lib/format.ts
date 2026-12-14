// Numbers, dates and prices in a locale, with the built-in Intl. Widgets get the page's locale as
// props.common.locale; a Script gets it through options and can use Intl the same way.
import { htmlLang } from "../content/locales";

/** A number in a locale: formatNumber("en-ae", 1234.5) → "1,234.5". */
export const formatNumber = (locale: string, value: number, options?: Intl.NumberFormatOptions): string =>
  new Intl.NumberFormat(htmlLang(locale), options).format(value);

/** A date ("2026-12-08", or a Date) in a locale: formatDate("en-ae", "2026-12-08") → "8 December 2026". */
export const formatDate = (
  locale: string,
  date: string | Date,
  options: Intl.DateTimeFormatOptions = { dateStyle: "long" },
): string => new Intl.DateTimeFormat(htmlLang(locale), { timeZone: "UTC", ...options }).format(new Date(date));

/** A price in a locale and currency: formatPrice("en-ae", 99, "AED") → "AED 99.00". */
export const formatPrice = (locale: string, amount: number, currency: string): string =>
  formatNumber(locale, amount, { style: "currency", currency });
