import { describe, expect, test } from "bun:test";
import { cutMarkers, markerStyle } from "./markers";

const cut = (text: string, keep: string[] = [], style: "markdown" | "hash" = "markdown") =>
  cutMarkers(text, style, new Set(keep), "file");

const DOC = "# Title\n\n<!-- cms:sanity -->\nSanity.\n<!-- /cms:sanity -->\n\nEnd.\n";

describe("cutMarkers", () => {
  test("keeps a chosen option's text without the markers, and cuts the others' with one blank line left", () => {
    expect(cut(DOC, ["cms:sanity"])).toBe("# Title\n\nSanity.\n\nEnd.\n");
    expect(cut(DOC)).toBe("# Title\n\nEnd.\n");
  });

  test("a marker at the end of a line is about that line, in a table too", () => {
    const table = "| a | b |\n|---|---|\n| 1 | One <!-- email:google --> |\n| 2 | Two |\n";
    expect(cut(table, ["email:google"])).toBe("| a | b |\n|---|---|\n| 1 | One |\n| 2 | Two |\n");
    expect(cut(table)).toBe("| a | b |\n|---|---|\n| 2 | Two |\n");
  });

  test("a block inside another needs both", () => {
    const nested = "<!-- email -->\nAny.\n<!-- email:google -->\nGoogle.\n<!-- /email:google -->\n<!-- /email -->\n";
    expect(cut(nested, ["email", "email:google"])).toBe("Any.\nGoogle.\n");
    expect(cut(nested, ["email"])).toBe("Any.\n");
    expect(cut(nested, ["email:google"])).toBe("\n");
  });

  test("YAML and env files use # comments; other comments stay", () => {
    const yaml = "a: 1\n# cms:sanity\nb: 2\n# /cms:sanity\n# email address\nc: 3\n";
    expect(cut(yaml, [], "hash")).toBe("a: 1\n# email address\nc: 3\n");
  });

  test("text without markers is unchanged, blank lines and all", () => {
    expect(cut("a\n\n\nb")).toBe("a\n\n\nb");
  });

  test("a marker never closed, or closed without being open, is an error", () => {
    expect(() => cut("<!-- email -->\na\n")).toThrow('marker "email" is never closed');
    expect(() => cut("a\n<!-- /email -->\n")).toThrow("file:2");
  });
});

test("only Markdown, YAML, .example files and .gitignore have markers", () => {
  expect(["docs/a.md", ".github/workflows/ci.yml", "web/.env.example", ".gitignore", "web/src/a.ts"].map(markerStyle)).toEqual([
    "markdown",
    "hash",
    "hash",
    "hash",
    undefined,
  ]);
});
