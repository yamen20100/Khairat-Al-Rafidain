import { build } from "esbuild";
import { cp, mkdir, mkdtemp, rm, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import os from "node:os";
import path from "node:path";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const stagingRoot = await mkdtemp(path.join(os.tmpdir(), "khairat-server-build-"));
const outputDir = path.join(projectRoot, "dist");
const stagingSrc = path.join(stagingRoot, "src");

try {
  await mkdir(stagingSrc, { recursive: true });
  await cp(path.join(projectRoot, "server.ts"), path.join(stagingRoot, "server.ts"));
  await cp(path.join(projectRoot, "src", "server"), path.join(stagingSrc, "server"), { recursive: true });
  await cp(path.join(projectRoot, "src", "lib"), path.join(stagingSrc, "lib"), { recursive: true });
  await cp(path.join(projectRoot, "src", "services"), path.join(stagingSrc, "services"), { recursive: true });
  await cp(path.join(projectRoot, "src", "store"), path.join(stagingSrc, "store"), { recursive: true });
  await cp(path.join(projectRoot, "src", "types.ts"), path.join(stagingSrc, "types.ts"));
  await mkdir(outputDir, { recursive: true });

  const stagedOutput = path.join(stagingRoot, "server.cjs");
  await build({
    absWorkingDir: stagingRoot,
    entryPoints: ["server.ts"],
    bundle: true,
    platform: "node",
    format: "cjs",
    packages: "external",
    sourcemap: true,
    nodePaths: [path.join(projectRoot, "node_modules")],
    outfile: stagedOutput,
  });

  await cp(stagedOutput, path.join(outputDir, "server.cjs"));
  await cp(`${stagedOutput}.map`, path.join(outputDir, "server.cjs.map"));
} finally {
  await rm(stagingRoot, { recursive: true, force: true });
}
