/**
 * Run package CLIs via node (avoids "Permission denied" when node_modules/.bin lacks +x on Linux).
 *
 * Usage: node scripts/run-cli.mjs <prisma|next|tsc> [...args]
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const entrypoints = {
  prisma: path.join(root, "node_modules", "prisma", "build", "index.js"),
  next: path.join(root, "node_modules", "next", "dist", "bin", "next"),
  tsc: path.join(root, "node_modules", "typescript", "lib", "tsc.js"),
};

const tool = process.argv[2];
const args = process.argv.slice(3);
const cli = entrypoints[tool];

if (!cli) {
  console.error(`Unknown CLI "${tool}". Use: ${Object.keys(entrypoints).join(", ")}`);
  process.exit(1);
}

const result = spawnSync(process.execPath, [cli, ...args], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});

process.exit(result.status === null ? 1 : result.status);
