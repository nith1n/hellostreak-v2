// Makes a project from this repo: its files, without what belongs to options the project didn't choose.
import { chmod, mkdir, readdir, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { cutMarkers, markerStyle } from "./markers";
import { CMS, EMAIL, names, STARTER, type Option } from "./options";

export const ROOT = resolve(import.meta.dir, "..");

export interface Choices {
  /** The project's name: lowercase letters, digits and hyphens. */
  name: string;
  /** A name in CMS, or none. */
  cms: string;
  /** A name in EMAIL, or none. */
  email: string;
}

/** What is wrong with a project name; undefined if nothing is. */
export const nameProblem = (name: string): string | undefined => {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
    return `"${name}" can't be a project name: use lowercase letters, digits and single hyphens, starting with a letter`;
  }
  if (name === "web" || name === "studio") return `"${name}" is the name of a folder in the project: choose another`;
  return undefined;
};

/** The chosen option in a group; undefined for none. A name the group doesn't have is an error. */
const chosen = (group: Record<string, Option>, flag: string, name: string): Option | undefined => {
  if (name === "none") return undefined;
  if (!Object.hasOwn(group, name)) {
    throw new Error(`--${flag} "${name}" is not one of: ${[...Object.keys(group), "none"].join(", ")}`);
  }
  return group[name];
};

/** Tells whether something is left out: it belongs to an option, and to none of the chosen ones. */
const leftOut = (options: Option[], picked: Option[], of: (option: Option) => string[] | undefined) => {
  const kept = new Set(picked.flatMap((option) => of(option) ?? []));
  const owned = new Set(options.flatMap((option) => of(option) ?? []).filter((item) => !kept.has(item)));
  return (item: string) => owned.has(item);
};

/** web/src/sources/registry.ts with only the chosen CMS. */
export const registry = (cms: string): string => {
  const [importLine, entries] = cms === "none" ? ["", "{}"] : [`import { ${cms} } from "./${cms}";\n`, `{ ${cms} }`];
  return `// Every CMS the site can read from, by the name CMS selects it with. A project without one has none here.
import type { Cms } from "./cms";
${importLine}
export const cmses: Record<string, Cms> = ${entries};
`;
};

type Json = Record<string, unknown>;

/** A file's path in the npm package: npm leaves out files named .gitignore, so they get another name. */
export const packedPath = (path: string): string => path.replace(/(^|\/)\.gitignore$/, "$1_gitignore");

/** In the npm package, the list of the starter's files (pack.ts). This repo has none. */
const PACKED = Bun.file(join(ROOT, "files.json"));
const isPacked = await PACKED.exists();

/** Where a file of the starter is. */
const source = (path: string): string => join(ROOT, isPacked ? packedPath(path) : path);

/** The files git has in this repo, so nothing ignored (node_modules, .env.local) is copied. */
export const starterFiles = async (): Promise<string[]> => {
  if (isPacked) return (await PACKED.json()) as string[];
  const git = Bun.spawn(["git", "ls-files", "-z"], { cwd: ROOT, stdout: "pipe", stderr: "pipe" });
  const [list, error] = await Promise.all([new Response(git.stdout).text(), new Response(git.stderr).text()]);
  if ((await git.exited) !== 0) throw new Error(`Can't list the starter's files: ${error.trim()}`);
  return list.split("\0").filter(Boolean);
};

/** Every file of the project by its path: its text, or bytes when it isn't text. Writes nothing. */
export const projectFiles = async ({ name, cms, email }: Choices): Promise<Map<string, string | Uint8Array>> => {
  const problem = nameProblem(name);
  if (problem) throw new Error(problem);
  const picked = [chosen(CMS, "cms", cms), chosen(EMAIL, "email", email)].filter((option) => option !== undefined);
  const options = [STARTER, ...Object.values(CMS), ...Object.values(EMAIL)];
  const without = (of: (option: Option) => string[] | undefined) => leftOut(options, picked, of);

  const fileLeftOut = without((option) => option.files);
  const isLeftOut = (path: string) =>
    fileLeftOut(path) || path.split("/").some((_, i, parts) => i > 0 && fileLeftOut(`${parts.slice(0, i).join("/")}/`));
  const keep = new Set([
    ...(cms === "none" ? [] : [`cms:${cms}`]),
    ...(email === "none" ? [] : ["email", `email:${email}`]),
  ]);

  const edits: Record<string, (text: string) => string> = {
    "web/src/sources/registry.ts": () => registry(cms),
    "package.json": (text) => {
      const json = JSON.parse(text) as { workspaces: string[]; scripts: Json };
      const workspaceLeftOut = without((option) => option.workspaces);
      const scriptLeftOut = without((option) => option.scripts);
      json.workspaces = json.workspaces.filter((workspace) => !workspaceLeftOut(workspace));
      json.scripts = Object.fromEntries(Object.entries(json.scripts).filter(([script]) => !scriptLeftOut(script)));
      return `${JSON.stringify(json, null, 2)}\n`;
    },
    ".github/iac-config.json": (text) => {
      const blockLeftOut = without((option) => option.iacBlocks);
      const variableLeftOut = without((option) => option.iacVariables);
      const applicationLeftOut = without((option) => option.iacApplications);
      const withoutVariables = (scope: Json) => {
        if (!scope.extra_variables) return;
        scope.extra_variables = Object.fromEntries(
          Object.entries(scope.extra_variables).filter(([variable]) => !variableLeftOut(variable)),
        );
      };
      const config = Object.fromEntries(
        Object.entries(JSON.parse(text) as Json).filter(([block]) => !blockLeftOut(block)),
      ) as Json & { environments: Record<string, Json & { applications: { name: string }[] }> };
      config.project_name = name;
      withoutVariables(config);
      for (const environment of Object.values(config.environments)) {
        withoutVariables(environment);
        environment.applications = environment.applications.filter((application) => !applicationLeftOut(application.name));
      }
      return `${JSON.stringify(config, null, 2)}\n`;
    },
  };

  const files = new Map<string, string | Uint8Array>();
  for (const path of await starterFiles()) {
    if (isLeftOut(path)) continue;
    const bytes = await Bun.file(source(path)).bytes();
    // Images and fonts: copied as they are.
    if (bytes.includes(0)) {
      files.set(path, bytes);
      continue;
    }
    let text = new TextDecoder().decode(bytes);
    const style = markerStyle(path);
    if (style) text = cutMarkers(text, style, keep, path);
    text = edits[path]?.(text) ?? text;
    for (const [starterName, projectName] of names(name)) text = text.replaceAll(starterName, projectName);
    files.set(path, text);
  }
  return files;
};

/** An error if a project can't go into target: it must be a new or an empty folder. */
export const checkTarget = async (target: string): Promise<void> => {
  const existing = await readdir(target).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error.code === "ENOTDIR" ? new Error(`${target} is a file`) : error;
  });
  if (existing.length) throw new Error(`${target} isn't empty: choose a new folder`);
};

/** Writes the project into target (checkTarget). */
export const generate = async (target: string, choices: Choices): Promise<void> => {
  await checkTarget(target);
  // Everything is worked out before anything is written, so an error leaves no half-made project.
  const files = await projectFiles(choices);
  for (const [path, content] of files) {
    const to = join(target, path);
    await mkdir(dirname(to), { recursive: true });
    await Bun.write(to, content);
    // Scripts stay executable.
    const { mode } = await stat(source(path));
    if (mode & 0o111) await chmod(to, 0o755);
  }
};
