/** Fails when the script that the built page loads at once is over its limit. Run it after a build. */
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { LIMITS } from "../src/shared/limits.ts";

const site = ".cloudflare/output/v1/workers/default/assets";
const html = readFileSync(`${site}/index.html`, "utf8");

// Vite writes a preload tag for each chunk that the entry imports, so these tags name the whole initial script.
const chunks = [...html.matchAll(/(?:src|href)="(\/[^"]+\.js)"/g)].map((match) => match[1]);
if (chunks.length === 0) throw new Error(`${site}/index.html loads no script`);

const bytes = chunks.reduce((sum, chunk) => sum + gzipSync(readFileSync(site + chunk)).length, 0);
console.log(`Initial script: ${bytes} bytes gzip in ${chunks.length} file(s), limit ${LIMITS.initialJsGzipBytes}`);
if (bytes > LIMITS.initialJsGzipBytes) process.exit(1);
