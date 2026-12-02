// A page's content: the values of each widget on it, by widget id.
import type { Data, Fields, Widget } from "./defineWidget";
import widgets from "./widgets";

type Widgets = typeof widgets;
type WidgetName = Capitalize<keyof Widgets>;
type FieldsOf<N extends WidgetName> = Widgets[Uncapitalize<N>]["fields"];
type Values<N extends WidgetName> = Partial<Data<FieldsOf<N>>>;

interface WidgetUse<F extends Fields = Fields> {
  widget: Widget<F>;
  data: Data<F>;
}

/** Any page. */
export type PageContent = Record<string, { widget: { name: string; fields: Fields }; data: object }>;

type Page<P> = { [Id in keyof P]: WidgetUse<Id extends WidgetName ? FieldsOf<Id> : Fields> };

const byName = new Map(Object.values<Widget>(widgets).map((widget) => [widget.name, widget]));
const findWidget = (name: string) => byName.get(name.charAt(0).toLowerCase() + name.slice(1));

/** A widget under another id, to have it on a page more than once. */
export const use = <N extends WidgetName>(name: N, values: Values<N>) => {
  const widget = findWidget(name) as Widget;
  return { widget, data: { ...widget.defaults, ...values } } as unknown as WidgetUse<FieldsOf<N>>;
};

/** An id that is a widget's name takes its values; any other id takes a `use`. */
export const definePage = <P>(page: {
  [Id in keyof P]: Id extends WidgetName ? Values<Id> : { widget: object; data: object };
}) =>
  Object.fromEntries(
    Object.entries(page).map(([id, entry]) => [id, findWidget(id) ? use(id as WidgetName, entry as object) : entry]),
  ) as Page<P>;

type PageData<P> = { [Id in keyof P]: P[Id] extends { data: infer D } ? D : never };

/** A widget placed on a page: its id there, its file in src/widgets, and its data. */
export interface PlacedWidget {
  id: string;
  type: string;
  data: object;
}

/** A page whose widgets editors can add, remove and reorder: its page head, then the list. */
export interface ListPage {
  head: object;
  widgets: PlacedWidget[];
}

/** Widgets a page has once, outside its list. */
export const FIXED_WIDGETS = [widgets.pageHead.name];

/** A widget's file in src/widgets, from its name: "helloBanner" → "HelloBanner". */
export const widgetType = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

/** The second and later uses of a widget on a page get an idSuffix, so their DOM ids don't clash. */
export const withIdSuffixes = (placed: PlacedWidget[]): PlacedWidget[] => {
  const seen = new Set<string>();
  return placed.map((widget) => {
    const repeat = seen.has(widget.type);
    seen.add(widget.type);
    return repeat ? { ...widget, data: { ...widget.data, idSuffix: `-${widget.id}` } } : widget;
  });
};

const placedOf = (page: PageContent): PlacedWidget[] =>
  Object.entries(page).map(([id, { widget, data }]) => ({ id, type: widgetType(widget.name), data }));

/** Each widget's data, by widget id. */
export const pageData = <P extends Record<string, { data: object }>>(page: P): PageData<P> =>
  Object.fromEntries(
    withIdSuffixes(placedOf(page as unknown as PageContent)).map(({ id, data }) => [id, data]),
  ) as PageData<P>;

/** A page in code as a list page; its widgets are in the order they are written. */
export const listPage = (page: PageContent): ListPage => {
  const placed = placedOf(page);
  const isFixed = (type: string) => FIXED_WIDGETS.some((name) => widgetType(name) === type);
  const head = placed.find(({ type }) => type === widgetType(widgets.pageHead.name));
  return { head: head?.data ?? {}, widgets: placed.filter(({ type }) => !isFixed(type)) };
};

/** A widget's definition from its name, such as "helloBanner". */
export const widgetNamed = (name: string) => byName.get(name);
