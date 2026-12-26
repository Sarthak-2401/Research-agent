import { spawn } from "node:child_process";
import { createServer } from "vite";
const api = spawn(
  process.execPath,
  ["node_modules/tsx/dist/cli.mjs", "backend/src/server.tsx"],
  { stdio: "inherit" },
);
api.on("exit", (code) => {
  if (code && code !== 0) process.exitCode = code;
});
const vite = await createServer({
  configFile: "frontend/vite.config.tsx",
  root: "frontend",
});
try {
  await vite.listen();
  vite.printUrls();
} catch (e) {
  api.kill();
  throw e;
}
const stop = async () => {
  api.kill();
  await vite.close();
  process.exit(0);
};
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
