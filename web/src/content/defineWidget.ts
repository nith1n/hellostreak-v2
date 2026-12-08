// Studio loads this file too, so no CMS, React or streak-forge imports here.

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
}

export type Field = { required?: boolean; description?: string } & (
  | { type: keyof Values }
  | { type: "list"; of: Fields }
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

/** The values of a set of fields. */
export type Data<F extends Fields> = {
  [K in RequiredName<F>]: ValueOf<F[K]>;
} & {
  [K in Exclude<keyof F, RequiredName<F>>]?: ValueOf<F[K]>;
};

export interface Widget<F extends Fields = Fields> {
  /** Its file name in src/widgets, starting with a lowercase letter. */
  name: string;
  fields: F;
  defaults?: Partial<Data<F>>;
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
