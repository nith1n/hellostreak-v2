// Page content from Sanity. Nothing else in web knows about Sanity.
import type { Field, Fields } from "../content/defineWidget";
import { widgetNamed, widgetType, type ListPage, type PlacedWidget } from "../content/definePage";
import widgets from "../content/widgets";

type Raw = Record<string, unknown>;

const API_VERSION = "2025-02-19";

const config = () => {
  const projectId = process.env.SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_DATASET;
  if (!projectId || !dataset) throw new Error("[sanity] Set both SANITY_PROJECT_ID and SANITY_DATASET");
  return { projectId, dataset };
};

export const isSanityConfigured = () => Boolean(process.env.SANITY_PROJECT_ID);

const fetchDocument = async (id: string): Promise<Raw | null> => {
  const { projectId, dataset } = config();
  const url = new URL(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}`);
  url.searchParams.set("query", "*[_id == $id][0]");
  url.searchParams.set("$id", JSON.stringify(id));
  url.searchParams.set("perspective", "published");
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`[sanity] ${response.status} ${(await response.text()).slice(0, 300)}`);
  return ((await response.json()) as { result: Raw | null }).result;
};

// An image's id holds what its URL needs: "image-<hash>-<width>x<height>-<format>".
const imageUrl = (image: unknown) => {
  const id = (image as { asset?: { _ref?: string } }).asset?._ref;
  const [, hash, size, format] = id?.match(/^image-(\w+)-(\d+x\d+)-(\w+)$/) ?? [];
  const { projectId, dataset } = config();
  return hash && `https://cdn.sanity.io/images/${projectId}/${dataset}/${hash}-${size}.${format}`;
};

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length);

const toValue = (field: Field, value: unknown): unknown => {
  if (isEmpty(value)) return undefined;
  switch (field.type) {
    case "image":
      return imageUrl(value);
    case "link": {
      const { label, href } = value as Raw;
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

/**
 * A published page with a widget list; undefined if there is no such page.
 * A part the page doesn't have yet (its page head or its list) is left out.
 */
export const getSanityListPage = async (id: string): Promise<Partial<ListPage> | undefined> => {
  const document = await fetchDocument(id);
  if (!document) return undefined;
  const head = document.pageHead as Raw | undefined;
  const items = document.widgets as Raw[] | undefined;
  return {
    ...(head && { head: toData(widgets.pageHead.fields, head) }),
    ...(items && { widgets: items.flatMap((item) => toPlaced(id, item)) }),
  };
};
