import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ref = JSON.parse(
  await readFile(path.join(root, "data", "reference.json"), "utf8"),
);
