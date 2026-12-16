/**
 * Every widget renders without throwing when its data or common props are missing.
 *
 * Run with:  bun test
 */

import { describe, test, expect } from "bun:test";
import PageHead from "../widgets/PageHead";
import HelloNav from "../widgets/HelloNav";
import HelloBanner from "../widgets/HelloBanner";
import HelloFeatures from "../widgets/HelloFeatures";
import HelloFooter from "../widgets/HelloFooter";
import CookieConsent from "../widgets/CookieConsent";
import Locations from "../widgets/Locations";
import ContactForm from "../widgets/ContactForm";
import MapEmbed from "../widgets/MapEmbed";
import VideoEmbed from "../widgets/VideoEmbed";
import WhatsAppButton from "../widgets/WhatsAppButton";

// ─── Widget defaults / optional-chaining safety ───────────────────────────────
// CLAUDE.md: "data is always optional — always use optional chaining." These
// call every real widget with {} and { data: undefined } and assert none
// throw, which is exactly what breaks if a widget regresses to unguarded
// `props.data.field` access.
describe("Widget defaults — every widget tolerates missing data", () => {
  // Each widget has its own distinct `data` shape — `any` here is fine, the
  // test only cares that calling with {} / undefined data never throws.
  const widgets: Array<[string, (props: any) => unknown]> = [
    ["PageHead", PageHead],
    ["HelloNav", HelloNav],
    ["HelloBanner", HelloBanner],
    ["HelloFeatures", HelloFeatures],
    ["HelloFooter", HelloFooter],
    ["MapEmbed", MapEmbed],
    ["Locations", Locations],
    ["CookieConsent", CookieConsent],
    ["ContactForm", ContactForm],
    ["VideoEmbed", VideoEmbed],
    ["WhatsAppButton", WhatsAppButton],
  ];

  for (const [name, Widget] of widgets) {
    test(`${name} does not throw with {} props`, () => {
      expect(() => Widget({})).not.toThrow();
    });

    test(`${name} does not throw with { data: undefined }`, () => {
      expect(() => Widget({ data: undefined })).not.toThrow();
    });

    test(`${name} does not throw with { common: undefined }`, () => {
      expect(() => Widget({ common: undefined })).not.toThrow();
    });
  }
});
