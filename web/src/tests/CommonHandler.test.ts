/**
 * Tests for CommonHandler — the reserved, once-per-build handler whose
 * output is threaded into every page handler as `{ common }`.
 *
 * Run with:  bun test
 */

import { describe, test, expect, beforeAll } from "bun:test";
import { footer } from "../content/footer";
import { header } from "../content/header";
import { site } from "../content/site";
import { strings } from "../content/strings";
import { codeSitePages } from "../content/pages";
import getCommonData from "../handlers/CommonHandler";

let data: Awaited<ReturnType<typeof getCommonData>>;

beforeAll(async () => {
  data = await getCommonData();
});

describe("CommonHandler", () => {
  test("returns the header, footer, strings and site settings in code, and the pages in code for links", () => {
    expect(data).toEqual({ header, footer, strings, site, pages: codeSitePages() });
  });

  test("every header link has a label and href", () => {
    expect(data.header.links?.length).toBeGreaterThan(0);
    for (const link of data.header.links ?? []) {
      expect(link.label).toBeTruthy();
      expect(link.href).toBeTruthy();
    }
  });

  test("the header has a call-to-action button", () => {
    expect(data.header.cta?.label).toBeTruthy();
  });

  test("the footer copyright shows the year", () => {
    expect(data.footer.copyright).toContain("{year}");
  });
});
