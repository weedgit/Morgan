import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ensureProjectEnv, root } from "./load-env.mjs";

ensureProjectEnv();

/** SQLite paths that must all be removed so prod does not keep an old dev copy. */
const dbFiles = [
  path.join(root, "prisma", "morgan.db"),
  path.join(root, "prisma", "morgan.db-journal"),
  path.join(root, "prisma", "morgan.db-wal"),
  path.join(root, "prisma", "morgan.db-shm"),
  path.join(root, "morgan.db"),
  path.join(root, "morgan.db-journal"),
  path.join(root, "morgan.db-wal"),
  path.join(root, "morgan.db-shm"),
];

for (const file of dbFiles) {
  if (fs.existsSync(file)) {
    fs.unlinkSync(file);
    console.log("Removed", path.relative(root, file));
  }
}

const env = { ...process.env };
execSync("node scripts/prisma-cli.mjs db push", { cwd: root, stdio: "inherit", env });
execSync("node prisma/seed.mjs --admin-only", { cwd: root, stdio: "inherit", env });
console.log("\nEmpty database ready: admin / admin123 only. No demo members or tasks.");
