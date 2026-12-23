// Every CMS the site can read from, by the name CMS selects it with. A project without one has none here.
import type { Cms } from "./cms";
import { sanity } from "./sanity";

export const cmses: Record<string, Cms> = { sanity };
