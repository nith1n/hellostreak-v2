// Data every page shares: the header and footer, from CommonHandler, else their content in code,
// and the page's locale.
import { footer, type FooterData } from "../content/footer";
import { header, type HeaderData } from "../content/header";
import { DEFAULT_LOCALE, type Locale } from "../content/locales";

export interface CommonData {
  header?: HeaderData;
  footer?: FooterData;
}

export const siteCommon = (common?: CommonData, locale: Locale = DEFAULT_LOCALE) => ({
  header: common?.header ?? header,
  footer: common?.footer ?? footer,
  year: new Date().getFullYear(),
  locale,
});

export type SiteCommon = ReturnType<typeof siteCommon>;
