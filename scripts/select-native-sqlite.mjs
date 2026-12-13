import { copyFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const releaseBinary = path.join(projectRoot, "node_modules", "better-sqlite3", "build", "Release", "better_sqlite3.node");
const target = (process.env.SQLITE_NATIVE_TARGET === "electron" || process.argv.includes("--electron"))
  ? "better_sqlite3.node.electron119"
  : "better_sqlite3.node.node147";
const sourceBinary = path.join(projectRoot, "native", target);

await access(sourceBinary);
await copyFile(sourceBinary, releaseBinary);
console.log(`[Native SQLite] Selected ${target}`);
