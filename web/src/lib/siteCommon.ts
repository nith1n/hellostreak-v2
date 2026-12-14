// Data every page shares: the header and footer in the page's locale, from CommonHandler, else
// their content in code, and the locale.
import { footer, footerDefinition, type FooterContent, type FooterData } from "../content/footer";
import { header, headerDefinition, type HeaderContent, type HeaderData } from "../content/header";
import { DEFAULT_LOCALE, type Locale } from "../content/locales";
import { localize } from "../content/localize";

/** What CommonHandler returns: the header and footer with every locale's values. */
export interface CommonData {
  header?: HeaderContent;
  footer?: FooterContent;
}

export const siteCommon = (common?: CommonData, locale: Locale = DEFAULT_LOCALE) => ({
  header: localize(headerDefinition.fields, common?.header ?? header, locale) as HeaderData,
  footer: localize(footerDefinition.fields, common?.footer ?? footer, locale) as FooterData,
  year: new Date().getFullYear(),
  locale,
});

export type SiteCommon = ReturnType<typeof siteCommon>;
