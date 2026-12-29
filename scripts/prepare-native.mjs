import { access, cp, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const output = resolve(root, "www");
const requiredFiles = [
  "index.html",
  "painel.html",
  "ai.js",
  "images.js",
  "campaigns.js",
  "reports.js",
  "catalog-tools.js",
  "qr.js",
  "sales.js",
  "pwa.js",
  "sw.js",
  "manifest.webmanifest",
  "offline.html"
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const file of requiredFiles) {
  await access(resolve(root, file));
  await cp(resolve(root, file), resolve(output, file));
}

await cp(resolve(root, "icons"), resolve(output, "icons"), { recursive: true });
console.log("Native web bundle prepared:", requiredFiles.length, "files + icons/");
