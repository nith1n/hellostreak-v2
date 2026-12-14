// Page content from Sanity. Nothing else in web knows about Sanity.
import { isLocalized, type Field, type Fields } from "../content/defineWidget";
import { widgetNamed, widgetType, type PlacedWidget } from "../content/definePage";
import { isLocale, localeOfKey, type Locale } from "../content/locales";
import widgets from "../content/widgets";
import type { Cms, CmsPage } from "./cms";

type Raw = Record<string, unknown>;

const API_VERSION = "2025-02-19";

const config = () => {
  const projectId = process.env.SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_DATASET;
  if (!projectId || !dataset) throw new Error("[sanity] Set both SANITY_PROJECT_ID and SANITY_DATASET");
  return { projectId, dataset };
};


// The same query asked again while it is on its way shares its answer (a page in each locale at
// once, the page list and the pages' locales). Nothing is kept once it is answered, so the dev
// server always reads what is published.
const pending = new Map<string, Promise<unknown>>();

const query = <T>(groq: string, params: Record<string, unknown>): Promise<T> => {
  const { projectId, dataset } = config();
  const url = new URL(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}`);
  url.searchParams.set("query", groq);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(`$${name}`, JSON.stringify(value));
  url.searchParams.set("perspective", "published");
  const key = url.toString();
  const asked = pending.get(key);
  if (asked) return asked as Promise<T>;
  const answer = (async () => {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`[sanity] ${response.status} ${(await response.text()).slice(0, 300)}`);
    return ((await response.json()) as { result: T }).result;
  })().finally(() => pending.delete(key));
  pending.set(key, answer);
  return answer;
};

const fetchDocument = (id: string) => query<Raw | null>("*[_id == $id][0]", { id });

/** The widths an image is offered in (srcset); src is the largest of them the image has. */
export const IMAGE_WIDTHS = [400, 800, 1200, 1600, 2000];

// An image's id holds its URL and size: "image-<hash>-<width>x<height>-<format>".
// Sanity resizes it (w) and serves it as WebP or AVIF where the browser takes them (auto=format);
// an SVG stays as it is.
const imageOf = (image: unknown) => {
  const id = (image as { asset?: { _ref?: string } } | undefined)?.asset?._ref;
  const [, hash, w, h, format] = id?.match(/^image-(\w+)-(\d+)x(\d+)-(\w+)$/) ?? [];
  if (!hash) return undefined;
  const { projectId, dataset } = config();
  const url = `https://cdn.sanity.io/images/${projectId}/${dataset}/${hash}-${w}x${h}.${format}`;
  const width = Number(w);
  const height = Number(h);
  if (format === "svg") return { src: url, width, height };
  const largest = Math.min(width, IMAGE_WIDTHS.at(-1)!);
  const widths = [...IMAGE_WIDTHS.filter((size) => size < largest), largest];
  const at = (size: number) => `${url}?w=${size}&auto=format`;
  return { src: at(widths.at(-1)!), width, height, srcset: widths.map((size) => `${at(size)} ${size}w`).join(", ") };
};

// A file's id holds what its URL needs: "file-<hash>-<extension>".
const fileUrl = (file: unknown) => {
  const id = (file as { asset?: { _ref?: string } }).asset?._ref;
  const [, hash, extension] = id?.match(/^file-(\w+)-(\w+)$/) ?? [];
  const { projectId, dataset } = config();
  return hash && `https://cdn.sanity.io/files/${projectId}/${dataset}/${hash}.${extension}`;
};

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length);

const isObject = (value: unknown): value is Raw => !!value && typeof value === "object" && !Array.isArray(value);

/**
 * A translated value as Sanity stores it ({ en_ae: …, ar_ae: … }) as a value per locale
 * ({ "en-ae": …, "ar-ae": … }), each read with read; undefined if no locale has one. A value
 * stored before the field was translated (a plain string) is the same in every locale.
 */
const perLocale = (value: unknown, read: (value: unknown) => unknown): unknown => {
  const entries = isObject(value) ? Object.entries(value).filter(([key]) => !key.startsWith("_")) : [];
  if (!entries.length || !entries.every(([key]) => localeOfKey(key))) return read(value);
  const values = entries.flatMap(([key, item]) => {
    const itemValue = isEmpty(item) ? undefined : read(item);
    return itemValue === undefined ? [] : [[localeOfKey(key)!, itemValue] as const];
  });
  return values.length ? Object.fromEntries(values) : undefined;
};

const toValue = (field: Field, value: unknown): unknown => {
  if (isEmpty(value)) return undefined;
  if (isLocalized(field)) return perLocale(value, (item) => toValue({ ...field, localized: false } as Field, item));
  switch (field.type) {
    case "image": {
      const image = imageOf(value);
      const { alt } = value as Raw;
      return image && { ...image, ...(alt ? { alt } : {}) };
    }
    case "video": {
      const src = fileUrl(value);
      const { poster, title } = value as Raw;
      const posterSrc = imageOf(poster)?.src;
      return src && { src, ...(posterSrc && { poster: posterSrc }), ...(title ? { title } : {}) };
    }
    case "link": {
      // Its label is translated unless the field says localized: false.
      const { href } = value as Raw;
      const label = field.localized === false ? (value as Raw).label : perLocale((value as Raw).label, (item) => item);
      return label && href ? { label, href } : undefined;
    }
    case "list":
      return (value as Raw[]).map((item) => ({ id: item._key, ...toData(field.of, item) }));
    default:
      return value;
  }
};

const toData = (fields: Fields, raw: Raw): Raw =>
  Object.fromEntries(
    Object.entries(fields)
      .map(([name, field]) => [name, toValue(field, raw[name])] as const)
      .filter(([, value]) => value !== undefined),
  );

const toPlaced = (id: string, item: Raw): PlacedWidget[] => {
  const widget = widgetNamed(String(item._type));
  if (!widget) {
    console.warn(`[sanity] "${id}": no widget "${String(item._type)}" in code, leaving it out`);
    return [];
  }
  return [{ id: String(item._key), type: widgetType(widget.name), data: toData(widget.fields, item) }];
};

/** The locales a document is built in, from its Locales field; undefined if it has none. */
const localesOf = (document: Raw): Locale[] | undefined =>
  Array.isArray(document.locales) ? document.locales.map(String).filter(isLocale) : undefined;

/**
 * A published page with a widget list; undefined if there is no such page.
 * A part the page doesn't have yet (its page head, its list, its locales) is left out.
 */
const getListPage = async (id: string): Promise<CmsPage | undefined> => {
  const document = await fetchDocument(id);
  if (!document) return undefined;
  // Home has a page head; a page made in Sanity has its title and description in its metadata.
  const head = (document._type === "page" ? document : document.pageHead) as Raw | undefined;
  const items = document.widgets as Raw[] | undefined;
  const locales = localesOf(document);
  return {
    ...(head && { head: toData(widgets.pageHead.fields, head) }),
    ...(items && { widgets: items.flatMap((item) => toPlaced(id, item)) }),
    ...(locales && { locales }),
  };
};

/**
 * Every published page made in Sanity, and every document with a Locales field (the pages in
 * code): one query for both getPageList and getPageLocales, which are asked for together.
 */
const pagesAndLocales = () =>
  query<{ id: string; type: string; slug: string | null; locales?: unknown }[]>(
    '*[_type == "page" || defined(locales)] | order(slug.current asc){"id": _id, "type": _type, "slug": slug.current, locales}',
    {},
  );

/** Every published page made in Sanity: its document id, its URL slug, and its locales if it has them. */
const getPageList = async () =>
  (await pagesAndLocales())
    .filter(({ type }) => type === "page")
    .map(({ id, slug, locales }) => {
      const read = localesOf({ locales });
      return { id, slug, ...(read && { locales: read }) };
    });

/** The locales each published page with a Locales field is built in, by document id. */
const getPageLocales = async (): Promise<Record<string, Locale[]>> =>
  Object.fromEntries(
    (await pagesAndLocales()).flatMap(({ id, locales }) => {
      const read = localesOf({ locales });
      return read ? [[id, read]] : [];
    }),
  );

/**
 * Published documents whose fields are their content, such as the header, by id, each read
 * with its fields from code. A document that isn't published is left out.
 */
const getDocuments = async (fieldsById: Record<string, Fields>): Promise<Record<string, Raw>> => {
  const documents = await query<Raw[]>("*[_id in $ids]", { ids: Object.keys(fieldsById) });
  return Object.fromEntries(
    documents.flatMap((document) => {
      const fields = fieldsById[String(document._id)];
      return fields ? [[String(document._id), toData(fields, document)]] : [];
    }),
  );
};

/** Sanity as the CMS (see ./cms.ts). */
export const sanity: Cms = {
  env: ["SANITY_PROJECT_ID", "SANITY_DATASET"],
  getListPage,
  getPageList,
  getPageLocales,
  getDocuments,
};
