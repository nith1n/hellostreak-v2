import type { Cms } from "./cms";
import { sanity } from "./sanity";

export type { Cms } from "./cms";

/** Every CMS the site can read from, by the name CMS selects it with. */
const cmses: Record<string, Cms> = { sanity };

/**
 * The CMS the content comes from, chosen by the CMS env value: a name in cmses, or "none" (or no
 * value) for only the content in code. A CMS that doesn't exist, or whose own env values are
 * missing, is an error.
 */
export const getCms = (): Cms | undefined => {
  const name = process.env.CMS?.trim() || "none";
  if (name === "none") return undefined;
  const cms = cmses[name];
  if (!cms) throw new Error(`[cms] CMS="${name}" is not one of: ${[...Object.keys(cmses), "none"].join(", ")}`);
  const missing = cms.env.filter((env) => !process.env[env]);
  if (missing.length > 0) throw new Error(`[cms] CMS=${name} needs ${missing.join(" and ")}`);
  return cms;
};
