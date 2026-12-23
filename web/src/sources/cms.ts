// What src/source.ts needs from a CMS. To use another CMS, add a file in src/sources that
// provides this and add it to cmses in src/sources/registry.ts; CMS=<its name> then selects it.
// Nothing outside src/sources changes.
import type { Fields } from "../content/defineWidget";
import type { ListPage } from "../content/definePage";
import type { Locale } from "../content/locales";

/**
 * A page in the CMS: its page head and widget list, with a translated field's values per locale
 * ({ "en-ae": …, "ar-ae": … }), and the locales it is built in. A part it doesn't have is left out.
 */
export type CmsPage = Partial<ListPage> & { locales?: Locale[] };

export interface Cms {
  /** The env values it needs, such as its project id. Selecting it without them is an error. */
  env: string[];
  /**
   * A published page with a widget list, by document id; undefined if there is no such page.
   * A part the page doesn't have yet (its page head, its list or its locales) is left out.
   */
  getListPage: (id: string) => Promise<CmsPage | undefined>;
  /** Every published page made in the CMS: its document id, its URL slug, and its locales if it has them. */
  getPageList: () => Promise<{ id: string; slug: string | null; locales?: Locale[] }[]>;
  /** The locales each published page is built in, by document id: the pages that have them set. */
  getPageLocales: () => Promise<Record<string, Locale[]>>;
  /**
   * Published documents whose fields are their content, such as the header, by id, each read
   * with its fields from code, translated fields per locale. A document that isn't published is left out.
   */
  getDocuments: (fieldsById: Record<string, Fields>) => Promise<Record<string, Record<string, unknown>>>;
}
