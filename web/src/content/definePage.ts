// A page's content: the values of each widget on it, by widget id, and the locales it is in.
import type { Content, Data, Fields, Widget } from "./defineWidget";
import { localize } from "./localize";
import { LOCALES, type Locale } from "./locales";
import widgets from "./widgets";

type Widgets = typeof widgets;
type WidgetName = Capitalize<keyof Widgets>;
type FieldsOf<N extends WidgetName> = Widgets[Uncapitalize<N>]["fields"];
type Values<N extends WidgetName> = Partial<Content<FieldsOf<N>>>;

interface WidgetUse<F extends Fields = Fields> {
  widget: Widget<F>;
  data: Content<F>;
}

/** Any page. */
export type PageContent = Record<string, { widget: { name: string; fields: Fields }; data: object }>;

type Page<P> = { [Id in keyof P]: WidgetUse<Id extends WidgetName ? FieldsOf<Id> : Fields> };

const byName = new Map(Object.values<Widget>(widgets).map((widget) => [widget.name, widget]));

/** A widget's file in src/widgets, from its name: "helloBanner" → "HelloBanner". */
export const widgetType = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

/** A widget's definition name, from its file in src/widgets: "HelloBanner" → "helloBanner". */
export const widgetNameOf = (type: string) => type.charAt(0).toLowerCase() + type.slice(1);

/** A widget's definition from its file in src/widgets, such as "HelloBanner". */
export const widgetOfType = (type: string) => byName.get(widgetNameOf(type));

/** A widget under another id, to have it on a page more than once. */
export const use = <N extends WidgetName>(name: N, values: Values<N>) => {
  const widget = widgetOfType(name) as Widget;
  return { widget, data: { ...widget.defaults, ...values } } as unknown as WidgetUse<FieldsOf<N>>;
};

const pageLocales = new WeakMap<object, readonly Locale[]>();

/**
 * An id that is a widget's name takes its values; any other id takes a `use`. The page is in every
 * locale unless options.locales lists the ones it is in; it isn't built in the others.
 */
export const definePage = <P>(
  page: { [Id in keyof P]: Id extends WidgetName ? Values<Id> : { widget: object; data: object } },
  options: { locales?: readonly Locale[] } = {},
) => {
  const defined = Object.fromEntries(
    Object.entries(page).map(([id, entry]) => [id, widgetOfType(id) ? use(id as WidgetName, entry as object) : entry]),
  ) as Page<P>;
  if (options.locales) pageLocales.set(defined, options.locales);
  return defined;
};

/** The locales a page in code is in: every locale unless its definePage lists them. */
export const localesOf = (page: object): readonly Locale[] => pageLocales.get(page) ?? LOCALES;

type PageData<P> = {
  [Id in keyof P]: P[Id] extends WidgetUse<infer F> ? Data<F> & { idSuffix?: string } : never;
};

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

/** The second and later uses of a widget on a page get an idSuffix, so their DOM ids don't clash. */
export const withIdSuffixes = (placed: PlacedWidget[]): PlacedWidget[] => {
  const seen = new Set<string>();
  return placed.map((widget) => {
    const repeat = seen.has(widget.type);
    seen.add(widget.type);
    return repeat ? { ...widget, data: { ...widget.data, idSuffix: `-${widget.id}` } } : widget;
  });
};

/** A widget's data in a locale, read with its definition; data of a widget with none is kept as it is. */
export const localizeWidget = (type: string, data: object, locale: Locale): object => {
  const widget = widgetOfType(type);
  return widget ? localize(widget.fields, data, locale) : data;
};

const placedOf = (page: PageContent, locale?: Locale): PlacedWidget[] =>
  Object.entries(page).map(([id, { widget, data }]) => ({
    id,
    type: widgetType(widget.name),
    data: locale ? localize(widget.fields, data, locale) : data,
  }));

/** Each widget's data in a locale, by widget id. */
export const pageData = <P extends Record<string, { data: object }>>(page: P, locale: Locale): PageData<P> =>
  Object.fromEntries(
    withIdSuffixes(placedOf(page as unknown as PageContent, locale)).map(({ id, data }) => [id, data]),
  ) as PageData<P>;

/**
 * A page in code as a list page in a locale; its widgets are in the order they are written.
 * Without a locale, the values are as written, with every locale's.
 */
export const listPage = (page: PageContent, locale?: Locale): ListPage => {
  const placed = placedOf(page, locale);
  const isFixed = (type: string) => FIXED_WIDGETS.some((name) => widgetType(name) === type);
  const head = placed.find(({ type }) => type === widgetType(widgets.pageHead.name));
  return { head: head?.data ?? {}, widgets: placed.filter(({ type }) => !isFixed(type)) };
};

/** A widget's definition from its name, such as "helloBanner". */
export const widgetNamed = (name: string) => byName.get(name);
