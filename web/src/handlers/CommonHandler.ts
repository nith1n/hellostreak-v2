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

import { footer } from "../content/footer";
import { header } from "../content/header";
import type { CommonData } from "../lib/siteCommon";

const getCommonData = async (): Promise<Required<CommonData>> => {
  console.info("[CommonHandler] fetching shared site data...");

  return { header, footer };
};

export default getCommonData;
