# create-streakv2-app

Creates a [Streak.js](https://www.npmjs.com/package/streak-forge) site with only the CMS and email
service it uses. It needs [Bun](https://bun.sh).

```bash
bunx create-streakv2-app                                      # asks for the folder, the CMS and the email service
bunx create-streakv2-app my-site --cms none --email google    # asks for nothing
```

| | |
|---|---|
| Folder | The project's folder, named after the project: lowercase letters, digits and hyphens. A path from the current folder, or `.` for the current folder itself. It must be new or empty |
| `--cms` | `sanity` or `none` |
| `--email` | What the contact form sends with: `cloudflare`, `google` or `none` |

It then runs `bun install` and starts a git repo, with nothing committed yet. The project's
`README.md` has the next steps.
