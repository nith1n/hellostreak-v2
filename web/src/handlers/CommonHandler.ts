// ─── Common Handler ────────────────────────────────────────────────────────
// Reserved, auto-discovered filename (CommonHandler.ts). Optional - if this
// file doesn't exist, nothing changes for other handlers.
//
// Called once for the whole `build`/`dev-build` run (shared across every
// page), but fresh on every single `dev` render (never cached) - so put API
// calls here that are the same across pages (the header and footer) to
// avoid every page's own handler repeating them.
//
// Its return value is passed into every other handler as the `common`
// argument: `export default async ({ common }) => {...}`.
// ─────────────────────────────────────────────────────────────────────────────

import type { CommonData } from "../lib/siteCommon";
import { getSitePages, getSiteParts } from "../source";

const getCommonData = async (): Promise<Required<CommonData>> => {
  console.info("[CommonHandler] fetching shared site data...");

  // The pages are for links: each page's links go to the pages of its locale.
  const [{ header, footer, strings }, pages] = await Promise.all([getSiteParts(), getSitePages()]);
  return { header, footer, strings, pages };
};

export default getCommonData;
