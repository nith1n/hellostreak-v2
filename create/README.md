# Creating a project

The CLI makes a new project from this repo, with only the CMS and email service it uses.

```bash
bunx create-streakv2-app                                      # asks for the folder, the CMS and the email service
bunx create-streakv2-app my-site --cms none --email google    # asks for nothing
```

That is the npm package, with the starter as it was when last [published](#publishing). In a clone of
this repo, `bun run create` does the same with the clone's files.

| | |
|---|---|
| Folder | The project's folder, named after the project: lowercase letters, digits and hyphens. A path from the current folder, or `.` for the current folder itself. It must be new or empty. In a clone, `../my-site` goes next to it |
| `--cms` | `sanity` or `none` |
| `--email` | What the contact form's Worker sends with: `cloudflare`, `google` or `none` |

It copies the starter's files (in a clone, the ones git has, with changes you haven't committed),
leaves out what belongs to the other options, puts in the project's name, runs `bun install` and starts a git repo, with nothing
committed yet. A project is on its own from then on: later changes here don't reach it.

With `none` for email the contact form is still on the Contact page, but can't send. The cookie
banner, the WhatsApp button, the widgets and the locales aren't options: change them in the project.

## How it knows what to leave out

- `options.ts` lists what belongs to each option: files, workspaces, scripts, and applications and
  variables in `.github/iac-config.json`. Something that belongs to several options stays if any of
  them is chosen.
- In files every project has (docs, `ci.yml`, `.env.example`), an option's text is between markers,
  which `markers.ts` cuts: see [CLAUDE.md](../CLAUDE.md).
- `web/src/sources/registry.ts` is written with only the chosen CMS.

## Publishing

The npm package, `create-streakv2-app`, is this CLI with a copy of the starter, so a change here
reaches new projects only once it's published:

1. Raise `version` in `create/package.json`: npm takes each version once.
2. `bun run create:pack` puts the package in `dist/`, from the files git has, with changes you
   haven't committed. Everything in it becomes public.
3. `npm publish ./dist`, logged in to npm (`npm login`).

`npm-README.md` is the package's page on npm.

## Adding an option

1. Add its code: [a CMS](../web/src/sources/cms.ts) or
   [an email service](../docs/contact-worker.md#changing-it).
2. Add it to `CMS` or `EMAIL` in `options.ts`. A CMS's name there is its name in `cmses` and its file's
   in `web/src/sources/`.
3. Put markers around its text in the docs, `ci.yml` and `web/.env.example`.
4. Add the words only it uses to `WORDS` in `generate.test.ts`, and run `bun test create/`: it makes
   every combination, and checks for leftovers and broken links.
