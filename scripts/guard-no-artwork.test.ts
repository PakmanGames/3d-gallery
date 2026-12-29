import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

const guard = join(import.meta.dirname, "guard-no-artwork.ts");
let repo: string;

beforeEach(() => {
	repo = mkdtempSync(join(tmpdir(), "museum-guard-"));
	execFileSync("git", ["init", "--quiet"], { cwd: repo });
});
afterEach(() => rmSync(repo, { recursive: true }));

function track(path: string) {
	mkdirSync(dirname(join(repo, path)), { recursive: true });
	writeFileSync(join(repo, path), "");
	execFileSync("git", ["add", "--force", path], { cwd: repo });
}
const run = () => spawnSync(process.execPath, [guard], { cwd: repo, encoding: "utf8" });

test.each([
	"models/piece.glb",
	"models/PIECE.GLB",
	"models/piece.gltf",
	"models/piece.blend",
	"models/piece.blend1",
	".env",
	"site/.env.local",
	".dev.vars",
	".dev.vars.content",
])("rejects a tracked %s and names it", (path) => {
	track(path);
	const result = run();
	expect(result.status).toBe(1);
	expect(result.stderr).toContain(path);
});

test("accepts code and documents, and a model that git does not track", () => {
	track("src/environment.ts");
	track("docs/blend.md");
	writeFileSync(join(repo, "piece.glb"), "");
	expect(run().status).toBe(0);
});
