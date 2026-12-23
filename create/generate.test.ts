import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import { pack } from "./pack";
import { generate, nameProblem, projectFiles, registry, ROOT, starterFiles } from "./generate";
import { markerIds, markerStyle } from "./markers";
import { CMS, EMAIL, STARTER, type Option } from "./options";

const cmses = [...Object.keys(CMS), "none"];
const emails = [...Object.keys(EMAIL), "none"];
const combinations = cmses.flatMap((cms) => emails.map((email) => ({ cms, email })));

const options: [string, Option][] = Object.entries({ ...CMS, ...EMAIL, starter: STARTER });
const read = (path: string) => Bun.file(join(ROOT, path)).text();
const iac = JSON.parse(await read(".github/iac-config.json"));
const pkg = JSON.parse(await read("package.json"));

describe.each(options)("option %s", (_, option) => {
  test("everything it names is in the repo", async () => {
    const files = await starterFiles();
    const environments = Object.values(iac.environments) as { applications: { name: string }[]; extra_variables: object }[];
    const applications = environments.flatMap((environment) => environment.applications.map(({ name }) => name));
    const variables = environments.flatMap((environment) => Object.keys(environment.extra_variables));
    expect(option.files.filter((file) => !files.some((f) => (file.endsWith("/") ? f.startsWith(file) : f === file)))).toEqual([]);
    expect(option.iacApplications.filter((name) => !applications.includes(name))).toEqual([]);
    expect((option.iacVariables ?? []).filter((name) => !variables.includes(name))).toEqual([]);
    expect((option.iacBlocks ?? []).filter((name) => !(name in iac))).toEqual([]);
    expect((option.workspaces ?? []).filter((name) => !pkg.workspaces.includes(name))).toEqual([]);
    expect((option.scripts ?? []).filter((name) => !(name in pkg.scripts))).toEqual([]);
  });
});

test("every marker names an option", async () => {
  const known = ["starter", "email", ...Object.keys(CMS).map((n) => `cms:${n}`), ...Object.keys(EMAIL).map((n) => `email:${n}`)];
  for (const path of await starterFiles()) {
    const style = markerStyle(path);
    if (style) expect({ path, unknown: markerIds(await read(path), style).filter((id) => !known.includes(id)) }).toEqual({ path, unknown: [] });
  }
});

test("the starter's CMS registry is the one written for its CMS", async () => {
  expect(registry("sanity")).toBe(await read("web/src/sources/registry.ts"));
});

/** Words that are only in projects with the option. */
const WORDS: Record<string, RegExp> = {
  sanity: /sanity(?!-check)|studio/i,
  cloudflare: /contact-form-cloudflare/,
  google: /contact-form-google|google-email|CONTACT_GOOGLE/,
};
/** The DevOps team's files, the same in every project. */
const DEVOPS = [".github/IAC-README.md", ".github/workflows/iac-cf-onboard.yml"];

describe.each(combinations)("a project with cms $cms and email $email", ({ cms, email }) => {
  const project = projectFiles({ name: "my-site", cms, email });
  const texts = async () => [...(await project)].filter((file): file is [string, string] => typeof file[1] === "string");

  test("has no markers, no starter files or names, and nothing about the other options", async () => {
    const others = Object.keys(WORDS).filter((name) => name !== cms && name !== email);
    const problems = (await texts()).flatMap(([path, text]) => [
      ...(path.startsWith("create/") ? [path] : []),
      ...(markerStyle(path) && markerIds(text, markerStyle(path)!).length ? [`${path}: markers`] : []),
      ...(/hello-?streak-(v2|app)/.test(text) ? [`${path}: the starter's name`] : []),
      // bun install takes what isn't used out of bun.lock.
      ...(DEVOPS.includes(path) || path === "bun.lock" ? [] : others.filter((name) => WORDS[name]!.test(path + text)).map((name) => `${path}: ${name}`)),
    ]);
    expect(problems).toEqual([]);
  });

  test("its docs link only to files it has", async () => {
    const paths = [...(await project).keys()];
    const broken = (await texts())
      .filter(([path]) => path.endsWith(".md"))
      .flatMap(([path, text]) =>
        [...text.replace(/```.*?```/gs, "").matchAll(/\]\(([^)\s]+)\)/g)]
          .map(([, link = ""]) => link.split("#")[0]!)
          .filter((link) => link && !/^(https?:|mailto:|\/)/.test(link))
          .map((link) => normalize(join(dirname(path), link)))
          .filter((to) => !paths.some((p) => p === to || p.startsWith(to.endsWith("/") ? to : `${to}/`)))
          .map((to) => `${path} → ${to}`),
      );
    expect(broken).toEqual([]);
  });

  test("its iac-config.json has its name and only its applications", async () => {
    const config = JSON.parse((await project).get(".github/iac-config.json") as string);
    expect(config.project_name).toBe("my-site");
    expect("sanity" in config).toBe(cms === "sanity");
    const names = config.environments.prod.applications.map(({ name }: { name: string }) => name);
    expect(names).toContain("web-streakjs");
    expect(names.includes("sanity-cms")).toBe(cms === "sanity");
    expect(names.filter((name: string) => name.startsWith("contact-form-"))).toEqual(email === "none" ? [] : [`contact-form-${email}`]);
    expect(config.environments.prod.extra_variables.SITE_URL).toBeTruthy();
  });
});

describe("choices", () => {
  test("an option that doesn't exist is an error", () => {
    expect(projectFiles({ name: "my-site", cms: "wordpress", email: "none" })).rejects.toThrow("sanity, none");
    expect(projectFiles({ name: "my-site", cms: "none", email: "toString" })).rejects.toThrow("cloudflare, google, none");
  });

  test("project names", () => {
    expect(["my-site", "site2"].map(nameProblem)).toEqual([undefined, undefined]);
    for (const name of ["", "My Site", "-a", "a--b", "a-", "2go", "a/b", "web", "studio"]) expect(nameProblem(name)).toBeTruthy();
  });
});

describe("generate", () => {
  const choices = { name: "my-site", cms: "none", email: "none" };
  const temporary: string[] = [];
  const folder = async () => {
    const path = await mkdtemp(join(tmpdir(), "create-"));
    temporary.push(path);
    return path;
  };
  afterAll(() => Promise.all(temporary.map((path) => rm(path, { recursive: true }))));

  test("writes the project's files, scripts still executable", async () => {
    const target = join(await folder(), "my-site");
    await generate(target, choices);
    expect(JSON.parse(await Bun.file(join(target, "package.json")).text())).toMatchObject({ name: "my-site", workspaces: ["web"] });
    expect((await stat(join(target, ".github/create-iac-token.sh"))).mode & 0o111).toBeTruthy();
    expect((await stat(join(target, "package.json"))).mode & 0o111).toBeFalsy();
  });

  test("refuses a folder that isn't empty, the starter's own too", async () => {
    const target = await folder();
    await Bun.write(join(target, "mine.txt"), "mine");
    await expect(generate(target, choices)).rejects.toThrow("isn't empty");
    expect(await readdir(target)).toEqual(["mine.txt"]);
    await expect(generate(ROOT, choices)).rejects.toThrow("isn't empty");
  });

  test("the npm package makes the same project", async () => {
    const packed = await folder();
    await pack(packed);
    const cli = (await import(join(packed, "starter/create/generate.ts"))) as typeof import("./generate");
    for (const cms of ["sanity", "none"]) {
      expect(await cli.projectFiles({ ...choices, cms })).toEqual(await projectFiles({ ...choices, cms }));
    }
  });

  test("an error in the choices writes nothing", async () => {
    const target = join(await folder(), "my-site");
    await expect(generate(target, { ...choices, cms: "wordpress" })).rejects.toThrow();
    expect(readdir(target)).rejects.toThrow();
  });
});
