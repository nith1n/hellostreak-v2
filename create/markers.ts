// Cuts the text of options a project doesn't have. Such text is between markers written as a comment,
// "<!-- cms:sanity -->" to "<!-- /cms:sanity -->" in Markdown and "# cms:sanity" to "# /cms:sanity" in
// YAML and env files, each on a line of its own; or it is one Markdown line with a marker at its end.

const ID = "(?:cms|email):[a-z0-9-]+|email|starter";
const BLOCK = {
  markdown: new RegExp(`^\\s*<!-- (/?)(${ID}) -->\\s*$`),
  hash: new RegExp(`^\\s*# (/?)(${ID})\\s*$`),
};
const LINE = new RegExp(` ?<!-- (${ID}) -->`);

/** How a file writes its markers; undefined for a file that can't have any. */
export const markerStyle = (path: string): keyof typeof BLOCK | undefined => {
  if (path.endsWith(".md")) return "markdown";
  return /\.(ya?ml|example)$|(^|\/)\.gitignore$/.test(path) ? "hash" : undefined;
};

/** The ids of the markers in a file's text. */
export const markerIds = (text: string, style: keyof typeof BLOCK): string[] =>
  text.split("\n").flatMap((line) => {
    const id = line.match(BLOCK[style])?.[2] ?? (style === "markdown" ? line.match(LINE)?.[1] : undefined);
    return id ? [id] : [];
  });

/** The text without its markers, and without what is marked with an id that isn't in keep. */
export const cutMarkers = (text: string, style: keyof typeof BLOCK, keep: ReadonlySet<string>, path: string): string => {
  const kept: string[] = [];
  const open: string[] = [];
  // Something was cut since the last line kept: the blank lines around it become one.
  let cut = false;
  for (const [i, line] of text.split("\n").entries()) {
    const block = line.match(BLOCK[style]);
    if (block) {
      const [, closing, id = ""] = block;
      if (!closing) open.push(id);
      else if (open.pop() !== id) throw new Error(`${path}:${i + 1}: "/${id}" closes a marker that isn't open`);
      cut = true;
      continue;
    }
    const lineId = style === "markdown" ? line.match(LINE)?.[1] : undefined;
    if (!open.every((id) => keep.has(id)) || (lineId && !keep.has(lineId))) {
      cut = true;
      continue;
    }
    if (cut && line === "" && (kept.length === 0 || kept.at(-1) === "")) continue;
    if (line !== "") cut = false;
    kept.push(lineId ? line.replace(LINE, "") : line);
  }
  if (open.length) throw new Error(`${path}: marker "${open.at(-1)}" is never closed`);
  return cut ? `${kept.join("\n").trimEnd()}\n` : kept.join("\n");
};
