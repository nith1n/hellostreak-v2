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


const query = async <T>(groq: string, params: Record<string, unknown>): Promise<T> => {
  const { projectId, dataset } = config();
  const url = new URL(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}`);
  url.searchParams.set("query", groq);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(`$${name}`, JSON.stringify(value));
  url.searchParams.set("perspective", "published");
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`[sanity] ${response.status} ${(await response.text()).slice(0, 300)}`);
  return ((await response.json()) as { result: T }).result;
};

const fetchDocument = (id: string) => query<Raw | null>("*[_id == $id][0]", { id });

// An image's id holds its URL and size: "image-<hash>-<width>x<height>-<format>".
const imageOf = (image: unknown) => {
  const id = (image as { asset?: { _ref?: string } } | undefined)?.asset?._ref;
  const [, hash, width, height, format] = id?.match(/^image-(\w+)-(\d+)x(\d+)-(\w+)$/) ?? [];
  if (!hash) return undefined;
  const { projectId, dataset } = config();
  const src = `https://cdn.sanity.io/images/${projectId}/${dataset}/${hash}-${width}x${height}.${format}`;
  return { src, width: Number(width), height: Number(height) };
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

/** Every published page made in Sanity: its document id, its URL slug, and its locales if it has them. */
const getPageList = async () => {
  const pages = await query<{ id: string; slug: string | null; locales?: unknown }[]>(
    '*[_type == "page"] | order(slug.current asc){"id": _id, "slug": slug.current, locales}',
    {},
  );
  return pages.map(({ id, slug, locales }) => {
    const read = localesOf({ locales });
    return { id, slug, ...(read && { locales: read }) };
  });
};

/** The locales each published page with a Locales field is built in, by document id. */
const getPageLocales = async (): Promise<Record<string, Locale[]>> => {
  const pages = await query<{ id: string; locales?: unknown }[]>('*[defined(locales)]{"id": _id, locales}', {});
  return Object.fromEntries(pages.flatMap(({ id, locales }) => {
    const read = localesOf({ locales });
    return read ? [[id, read]] : [];
  }));
};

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
