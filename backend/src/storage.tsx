import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../..",
  ),
  local = path.join(root, "local"),
  databasePath = path.join(local, "records.json"),
  inboxPath = path.join(local, "funding-inbox.json");

export { databasePath, inboxPath };
export const readJson = async (file: string, fallback: any) => {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (e: any) {
    if (e.code === "ENOENT") return fallback;
    throw e;
  }
};
export const writeJson = async (file: string, data: any) => {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  await writeFile(tmp, JSON.stringify(data, null, 2));
  await rename(tmp, file);
};
