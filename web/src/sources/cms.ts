// What src/source.ts needs from a CMS. To use another CMS, add a file in src/sources that
// provides this and add it to cmses in src/sources/index.ts; CMS=<its name> then selects it.
// Nothing outside src/sources changes.
import type { Fields } from "../content/defineWidget";
import type { ListPage } from "../content/definePage";

export interface Cms {
  /** The env values it needs, such as its project id. Selecting it without them is an error. */
  env: string[];
  /**
   * A published page with a widget list, by document id; undefined if there is no such page.
   * A part the page doesn't have yet (its page head or its list) is left out.
   */
  getListPage: (id: string) => Promise<Partial<ListPage> | undefined>;
  /** Every published page made in the CMS: its document id and its URL slug. */
  getPageList: () => Promise<{ id: string; slug: string | null }[]>;
  /**
   * Published documents whose fields are their content, such as the header, by id, each read
   * with its fields from code. A document that isn't published is left out.
   */
  getDocuments: (fieldsById: Record<string, Fields>) => Promise<Record<string, Record<string, unknown>>>;
}
