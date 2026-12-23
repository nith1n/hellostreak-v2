// Puts the npm package, create-streakv2-app, in dist/: this CLI with a copy of the starter.
//
//   bun run create:pack
import { chmod, mkdir, rm, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { packedPath, ROOT, starterFiles } from "./generate";

/** Of create/, the package needs only what runs. */
const CLI = ["create/index.ts", "create/generate.ts", "create/markers.ts", "create/options.ts"];

/** Writes the package into folder, replacing what's there. */
export const pack = async (folder: string): Promise<void> => {
  const files = (await starterFiles()).filter((path) => !path.startsWith("create/") || CLI.includes(path));
  await rm(folder, { recursive: true, force: true });
  for (const path of files) {
    const from = join(ROOT, path);
    const to = join(folder, "starter", packedPath(path));
    await mkdir(dirname(to), { recursive: true });
    await Bun.write(to, Bun.file(from));
    if ((await stat(from)).mode & 0o111) await chmod(to, 0o755);
  }
  await Bun.write(join(folder, "starter/files.json"), JSON.stringify(files.filter((path) => !path.startsWith("create/"))));
  await Bun.write(join(folder, "package.json"), Bun.file(join(ROOT, "create/package.json")));
  await Bun.write(join(folder, "README.md"), Bun.file(join(ROOT, "create/npm-README.md")));
};

if (import.meta.main) {
  const folder = join(ROOT, "dist");
  await pack(folder);
  console.info(`Packed ${folder}`);
}
