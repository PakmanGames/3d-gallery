import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { afterAll, beforeAll, expect, test } from "vitest";

const folder = mkdtempSync(join(tmpdir(), "museum-"));
afterAll(() => rmSync(folder, { recursive: true }));

/** A .glb file that holds this JSON and no geometry. */
function glbOf(json: object): Uint8Array {
	const text = JSON.stringify({ asset: { version: "2.0" }, ...json });
	const chunk = Buffer.from(text.padEnd(Math.ceil(text.length / 4) * 4));
	const header = new Uint32Array([0x46546c67, 2, 20 + chunk.length, chunk.length, 0x4e4f534a]);
	return Buffer.concat([new Uint8Array(header.buffer), chunk]);
}

beforeAll(async () => {
	const doc = new Document();
	const corners = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
	const positions = doc.createAccessor().setType("VEC3").setArray(corners).setBuffer(doc.createBuffer());
	const mesh = doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute("POSITION", positions));
	doc.createScene().addChild(doc.createNode().setMesh(mesh));
	const triangle = await new NodeIO().writeBinary(doc);

	mkdirSync(join(folder, "folder.glb"));
	const files = {
		"a.glb": triangle,
		"b.glb": triangle,
		"empty.glb": "",
		"text.glb": "This is not a model.",
		"cut-off.glb": triangle.subarray(0, 100),
		"no-scene.glb": glbOf({}),
		"draco.glb": glbOf({ extensionsUsed: ["KHR_draco_mesh_compression"] }),
		// Blender offers both names for Meshopt.
		"meshopt-ext.glb": glbOf({ extensionsUsed: ["EXT_meshopt_compression"] }),
		"meshopt-khr.glb": glbOf({ extensionsUsed: ["KHR_meshopt_compression"] }),
	};
	for (const [name, content] of Object.entries(files)) writeFileSync(join(folder, name), content);
});

/** Runs the command as pnpm does, from the repo root, or as a plain script when there is no `INIT_CWD`. */
function museum(args: string[], { cwd = ".", INIT_CWD }: { cwd?: string; INIT_CWD?: string }) {
	const run = spawnSync(process.execPath, [resolve("cli/museum.ts"), ...args], {
		cwd,
		env: { ...process.env, INIT_CWD },
		encoding: "utf8",
	});
	return { status: run.status, tables: run.stdout.match(/^.+\nfile bytes/gm), errors: run.stderr.trim().split("\n") };
}

test("prints one table per file, and finds a file from the folder where the command was typed", () => {
	const tables = ["a.glb\nfile bytes", "b.glb\nfile bytes"];
	expect(museum(["measure", "a.glb", "b.glb"], { INIT_CWD: folder })).toEqual({ status: 0, tables, errors: [""] });
	expect(museum(["measure", "a.glb", "b.glb"], { cwd: folder })).toEqual({ status: 0, tables, errors: [""] });
});

test("names each file that it cannot measure and the cause on one line, and still measures the others", () => {
	const bad = ["missing", "folder", "empty", "text", "cut-off", "no-scene", "draco", "meshopt-ext", "meshopt-khr"];
	const files = ["a.glb", ...bad.map((name) => `${name}.glb`), "b.glb"];
	const guide = "which docs/export-from-blender.md keeps off";
	expect(museum(["measure", ...files], { INIT_CWD: folder })).toEqual({
		status: 1,
		tables: ["a.glb\nfile bytes", "b.glb\nfile bytes"],
		errors: [
			expect.stringMatching(/^missing\.glb: .*no such file/),
			expect.stringMatching(/^folder\.glb: .*directory/),
			"empty.glb: not a .glb file",
			"text.glb: not a .glb file",
			expect.stringMatching(/^cut-off\.glb: cut off after 100 of \d+ bytes$/),
			"no-scene.glb: no scene in the file",
			`draco.glb: compressed with KHR_draco_mesh_compression, ${guide}`,
			`meshopt-ext.glb: compressed with EXT_meshopt_compression, ${guide}`,
			`meshopt-khr.glb: compressed with KHR_meshopt_compression, ${guide}`,
		],
	});
});

test.each([[[]], [["measure"]], [["weigh", "a.glb"]]])("prints how to use it when it gets %j", (args) => {
	expect(museum(args, { INIT_CWD: folder })).toEqual({
		status: 1,
		tables: null,
		errors: ["Usage: pnpm museum measure <file.glb>..."],
	});
});
