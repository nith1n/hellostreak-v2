// Data every page shares: the header and footer, from CommonHandler, else their content in code.
import { footer, type FooterData } from "../content/footer";
import { header, type HeaderData } from "../content/header";

export interface CommonData {
  header?: HeaderData;
  footer?: FooterData;
}

export const siteCommon = (common?: CommonData) => ({
  header: common?.header ?? header,
  footer: common?.footer ?? footer,
  year: new Date().getFullYear(),
});

export type SiteCommon = ReturnType<typeof siteCommon>;
