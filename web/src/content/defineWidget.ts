// A CMS's schema is built from this file too, so no CMS, React or streak-forge imports here.
import type { Locale } from "./locales";

interface Link {
  label: string;
  href: string;
}

/** An image: a URL, or a path in public/ ("/images/logo.svg"). */
export interface Image {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  /** The image in several widths, for <img srcset>, when the CMS can resize it. Not written in code. */
  srcset?: string;
}

/** A video file: a URL, or a path in public/ ("/videos/intro.mp4"). */
export interface Video {
  src: string;
  /** The image shown before it plays: a URL, or a path in public/. */
  poster?: string;
  title?: string;
}

/** Field types, and the value each one holds. */
interface Values {
  string: string;
  text: string;
  strings: string[];
  number: number;
  boolean: boolean;
  color: string;
  image: Image;
  video: Video;
  date: string;
  link: Link;
  /** A link on its own: a page ("/contact"), a section ("#features") or a full URL. */
  url: string;
}

/**
 * localized overrides whether a field differs per locale. Without it, text, images and videos do
 * (string, text, strings, image, video), a link's label does but its href doesn't, and the other
 * types don't. A list never does: its items are the same in every locale, and each item's fields
 * follow these rules.
 */
export type Field = { required?: boolean; description?: string } & (
  | { type: keyof Values; localized?: boolean }
  | { type: "list"; of: Fields; localized?: never }
);

export type Fields = Record<string, Field>;

type ValueOf<F> = F extends { type: "list"; of: infer Of extends Fields }
  ? ({ id: string } & Data<Of>)[]
  : F extends { type: infer T extends keyof Values }
    ? Values[T]
    : never;

type RequiredName<F extends Fields> = {
  [K in keyof F]: F[K] extends { required: true } ? K : never;
}[keyof F];

/** The values of a set of fields, in one locale: what widgets get. */
export type Data<F extends Fields> = {
  [K in RequiredName<F>]: ValueOf<F[K]>;
} & {
  [K in Exclude<keyof F, RequiredName<F>>]?: ValueOf<F[K]>;
};

/** A value for each locale; a locale left out has none. */
export type PerLocale<T> = { [L in Locale]?: T };

/** One value for every locale, or a value per locale. */
export type Localizable<T> = T | PerLocale<T>;

/** The field types that differ per locale unless their field says localized: false. */
export const LOCALIZED_TYPES = ["string", "text", "strings", "image", "video"] as const;

type LocalizedType = (typeof LOCALIZED_TYPES)[number];

type ContentOf<F> = F extends { type: "list"; of: infer Of extends Fields }
  ? ({ id: string } & Content<Of>)[]
  : F extends { type: infer T }
    ? keyof Values extends T
      ? Localizable<ValueOf<F>> | { label: Localizable<string>; href: string } // any field
      : KnownContentOf<F>
    : never;

type KnownContentOf<F> = F extends { localized: false }
    ? ValueOf<F>
    : F extends { localized: true }
      ? Localizable<ValueOf<F>>
      : F extends { type: "link" }
        ? { label: Localizable<string>; href: string }
        : F extends { type: LocalizedType }
          ? Localizable<ValueOf<F>>
          : ValueOf<F>;

/** The values of a set of fields as written in code: translated fields can have a value per locale. */
export type Content<F extends Fields> = {
  [K in RequiredName<F>]: ContentOf<F[K]>;
} & {
  [K in Exclude<keyof F, RequiredName<F>>]?: ContentOf<F[K]>;
};

/** Whether a field's whole value differs per locale (a link's label differs, but not the link). */
export const isLocalized = (field: Field) =>
  field.type !== "list" && (field.localized ?? (LOCALIZED_TYPES as readonly string[]).includes(field.type));

export interface Widget<F extends Fields = Fields> {
  /** Its file name in src/widgets, starting with a lowercase letter. */
  name: string;
  fields: F;
  defaults?: Partial<Content<F>>;
}

export const defineWidget = <const F extends Fields>(
  widget: Widget<F>,
): Widget<F> => widget;

/**
 * A widget's props.data. idSuffix is added to its DOM ids so a page can have it more
 * than once: empty for the first on a page, unique for the others.
 */
export type WidgetData<W extends { fields: Fields }> = Partial<
  Data<W["fields"]>
> & { idSuffix?: string };
