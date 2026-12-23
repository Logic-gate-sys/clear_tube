import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dist = join(process.cwd(), "dist");
const manifestPath = join(dist, "manifest.json");

function fail(message) {
  console.error("Build verification failed: " + message);
  process.exitCode = 1;
}

if (!existsSync(manifestPath)) {
  fail("dist/manifest.json is missing.");
  process.exit();
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const requiredFiles = [
  manifest.background?.service_worker,
  ...(manifest.content_scripts ?? []).flatMap((entry) => entry.js ?? []),
  manifest.action?.default_popup
].filter(Boolean);

for (const file of requiredFiles) {
  if (!existsSync(join(dist, file))) fail("Manifest references missing file: " + file);
}

for (const entry of manifest.content_scripts ?? []) {
  for (const file of entry.js ?? []) {
    const source = readFileSync(join(dist, file), "utf8");
    const hasModuleImport = source.startsWith("import ") ||
      source.includes("\nimport ") ||
      source.includes("import(") ||
      source.includes("import (");
    if (hasModuleImport) {
      fail("Content script must be bundled without ES module imports: " + file);
    }
  }
}

if (process.exitCode) process.exit();
console.log("Build output matches the MV3 manifest and content scripts are self-contained.");
