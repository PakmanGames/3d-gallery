import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

const biome = join(import.meta.dirname, "node_modules/.bin/biome");
let root: string;

beforeAll(() => {
	root = mkdtempSync(join(tmpdir(), "museum-biome-"));
	copyFileSync(join(import.meta.dirname, "biome.json"), join(root, "biome.json"));
});
afterAll(() => rmSync(root, { recursive: true }));

function lint(path: string, target: string) {
	mkdirSync(dirname(join(root, path)), { recursive: true });
	writeFileSync(join(root, path), `export * from "${target}";\n`);
	return spawnSync(biome, ["lint", "--vcs-enabled=false", path], { cwd: root, encoding: "utf8" });
}

test.each([
	["src/shell/planted.ts", "../exhibits/host.ts"],
	["src/shell/planted.ts", "../exhibits"],
	["src/exhibits/planted.ts", "../shell/shell.ts"],
	["src/plan/planted.ts", "three"],
	["src/shared/planted.ts", "three/addons/loaders/GLTFLoader.js"],
	["src/shared/planted.ts", "node:fs"],
	["src/shared/planted.ts", "node:fs/promises"],
	["src/shared/planted.ts", "fs"],
])("%s may not import %s", (path, target) => {
	const result = lint(path, target);
	expect(result.status).toBe(1);
	expect(result.stderr).toMatch(/noRestrictedImports|noNodejsModules/);
});

test.each([
	["src/shell/planted.ts", "../plan/types.ts"],
	["src/shell/planted.ts", "three"],
])("%s may import %s", (path, target) => {
	expect(lint(path, target).status).toBe(0);
});
