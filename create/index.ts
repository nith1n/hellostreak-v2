#!/usr/bin/env bun
// Makes a new project from this repo, with only the CMS and email service it uses:
//
//   bunx create-streakv2-app                                      asks for everything
//   bunx create-streakv2-app my-site --cms none --email google    asks for nothing
//
// In a clone of the repo, "bun run create" runs it with the clone's files.
import { basename, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkTarget, generate, nameProblem } from "./generate";
import { CMS, EMAIL, type Option } from "./options";

const names = (group: Record<string, Option>) => [...Object.keys(group), "none"].join(", ");

const USAGE = `Usage: bunx create-streakv2-app [folder] [--cms <name>] [--email <name>]

  folder    The project's folder, named after the project: a path from the current folder, or "." for
            the current folder itself. It must be new or empty.
  --cms     ${names(CMS)}
  --email   What the contact form sends with: ${names(EMAIL)}

What isn't given is asked for.`;

const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};

const interactive = Boolean(process.stdin.isTTY);

const askFolder = (): string => {
  if (!interactive) fail(`The project's folder is missing.\n\n${USAGE}`);
  for (;;) {
    const answer = (prompt("Project folder, such as my-site:") ?? fail("Cancelled.")).trim();
    const problem = nameProblem(basename(resolve(answer)));
    if (answer && !problem) return answer;
    console.info(problem ?? "Type a folder.");
  }
};

const askOption = (question: string, group: Record<string, Option>, flag: string): string => {
  if (!interactive) fail(`--${flag} is missing: ${names(group)}`);
  const choices = [...Object.entries(group).map(([name, { label }]) => ({ name, label })), { name: "none", label: "None" }];
  console.info(`\n${question}`);
  choices.forEach(({ label }, i) => console.info(`  ${i + 1}. ${label}`));
  for (;;) {
    const answer = (prompt("Number:") ?? fail("Cancelled.")).trim();
    const choice = choices[Number(answer) - 1] ?? choices.find(({ name }) => name === answer.toLowerCase());
    if (choice) return choice.name;
    console.info(`Type a number from 1 to ${choices.length}.`);
  }
};

const run = async (command: string[], cwd: string): Promise<boolean> =>
  (await Bun.spawn(command, { cwd, stdin: "ignore", stdout: "inherit", stderr: "inherit" }).exited) === 0;

const parse = () => {
  try {
    return parseArgs({
      args: Bun.argv.slice(2),
      allowPositionals: true,
      options: { cms: { type: "string" }, email: { type: "string" }, help: { type: "boolean", short: "h" } },
    });
  } catch (error) {
    return fail(`${(error as Error).message}\n\n${USAGE}`);
  }
};

const { values, positionals } = parse();
if (values.help) {
  console.info(USAGE);
  process.exit(0);
}
if (positionals.length > 1) fail(`Only one folder, not ${positionals.length}.\n\n${USAGE}`);

const target = resolve(positionals[0] ?? askFolder());
// Before the other questions, so nobody answers them for nothing.
const problem = nameProblem(basename(target));
if (problem) fail(problem);
await checkTarget(target).catch((error: Error) => fail(error.message));

const cms = values.cms ?? askOption("Which CMS?", CMS, "cms");
const email = values.email ?? askOption("What does the contact form send email with?", EMAIL, "email");

try {
  await generate(target, { name: basename(target), cms, email });
} catch (error) {
  fail((error as Error).message);
}
console.info(`\nCreated ${target}\n`);

const installed = await run(["bun", "install"], target);
if (!installed) console.error("\nbun install failed: run it again in the project.");
const hasRepo = await run(["git", "init", "--quiet"], target);
if (!hasRepo) console.error("\ngit init failed: run it again in the project.");

console.info(`
Next:
  cd ${target}
  bun run dev

Then see README.md, and docs/new-project.md to host it.`);
if (email === "none") {
  console.info(`
Without an email service the Contact page's form can't send: take ContactForm out of
web/src/content/pages/contact.ts and run "bun run sitemap" in web, or set one up (docs/integrations.md).`);
}
if (!installed || !hasRepo) process.exit(1);
