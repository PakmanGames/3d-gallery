import { Document, type GLTF, type Material, NodeIO, Primitive } from "@gltf-transform/core";
import { KHRLightsPunctual } from "@gltf-transform/extensions";
import { expect, test } from "vitest";
import { LIMITS } from "../src/shared/limits.ts";
import { type Measurement, measure, problems, table } from "./measure.ts";

/** A document with one scene, and a function that adds an indexed mesh to it. */
function model() {
	const doc = new Document();
	const scene = doc.createScene();
	const buffer = doc.createBuffer();
	const attribute = (type: "VEC2" | "VEC3" | "VEC4" | "MAT4", values: number[]) =>
		doc.createAccessor().setType(type).setArray(new Float32Array(values)).setBuffer(buffer);
	function mesh(positions: number[], indices: number[], material?: Material) {
		const index = doc.createAccessor().setType("SCALAR").setArray(new Uint16Array(indices)).setBuffer(buffer);
		const primitive = doc.createPrimitive().setIndices(index).setAttribute("POSITION", attribute("VEC3", positions));
		if (material) primitive.setMaterial(material);
		return doc.createMesh().addPrimitive(primitive);
	}
	const glb = () => new NodeIO().registerExtensions([KHRLightsPunctual]).writeBinary(doc);
	return { doc, scene, buffer, attribute, mesh, glb };
}

// 8 corners of a 1 m cube on the floor, and 12 triangles: 96 bytes of positions and 72 bytes of indices.
const CORNERS = [0, 1].flatMap((y) => [-0.5, 0.5].flatMap((z) => [-0.5, 0.5].flatMap((x) => [x, y, z])));
const FACES = [
	0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
];
const CUBE_BYTES = 168;

const QUAD = [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0];
const QUAD_FACES = [0, 1, 2, 2, 1, 3];
const QUAD_BYTES = 60;

/** Only the header, because nothing here decodes a pixel. */
function png(width: number, height: number): Uint8Array {
	const bytes = Buffer.alloc(33);
	bytes.write("\x89PNG\r\n\x1a\n", 0, "latin1");
	bytes.writeUInt32BE(13, 8);
	bytes.write("IHDR", 12);
	bytes.writeUInt32BE(width, 16);
	bytes.writeUInt32BE(height, 20);
	return new Uint8Array(bytes);
}

test("counts a cube exactly", async () => {
	const { doc, scene, mesh, glb } = model();
	scene.addChild(doc.createNode().setMesh(mesh(CORNERS, FACES)).setTranslation([2, 0, 0]));
	const file = await glb();
	expect(await measure(file)).toEqual({
		fileBytes: file.length,
		triangles: 12,
		drawCalls: 1,
		textures: [],
		gpuBytes: CUBE_BYTES,
		lights: [],
		clips: [],
		skins: 0,
		extensions: [],
		bounds: { min: [1.5, 0, -0.5], max: [2.5, 1, 0.5] },
	});
});

test("counts a textured mesh exactly, and a texture in two slots once", async () => {
	const { doc, scene, attribute, mesh, glb } = model();
	const wide = doc.createTexture().setImage(png(1024, 512)).setMimeType("image/png");
	const small = doc.createTexture().setImage(png(4, 4)).setMimeType("image/png");
	const material = doc.createMaterial().setBaseColorTexture(wide).setEmissiveTexture(wide).setNormalTexture(small);
	const quad = mesh(QUAD, QUAD_FACES, material);
	quad.listPrimitives()[0].setAttribute("TEXCOORD_0", attribute("VEC2", [0, 0, 1, 0, 0, 1, 1, 1]));
	scene.addChild(doc.createNode().setMesh(quad));
	expect(await measure(await glb())).toMatchObject({
		triangles: 2,
		drawCalls: 1,
		textures: [
			[1024, 512],
			[4, 4],
		],
		// Four bytes a pixel for every mipmap: 699,051 pixels of the wide texture and 21 of the small one.
		gpuBytes: QUAD_BYTES + 32 + 699_051 * 4 + 21 * 4,
	});
});

test("names a texture that it cannot measure", async () => {
	const { doc, glb } = model();
	doc.createTexture("Wood").setImage(new Uint8Array(8)).setMimeType("image/bmp");
	await expect(glb().then(measure)).rejects.toThrow('Texture "Wood" is not an image');
});

test("counts a lit scene exactly, with a mesh that is drawn twice and one material of three that needs two passes", async () => {
	const { doc, scene, mesh, glb } = model();
	const lights = doc.createExtension(KHRLightsPunctual);
	const lamp = (type: "point" | "directional", intensity: number) =>
		doc
			.createNode()
			.setExtension(KHRLightsPunctual.EXTENSION_NAME, lights.createLight().setType(type).setIntensity(intensity));
	const cube = mesh(CORNERS, FACES);
	const twoPasses = doc.createMaterial().setAlphaMode("BLEND").setDoubleSided(true);
	const transparent = doc.createMaterial().setAlphaMode("BLEND");
	const doubleSided = doc.createMaterial().setDoubleSided(true);
	const pane = mesh(QUAD, QUAD_FACES, twoPasses);
	for (const material of [transparent, doubleSided]) {
		pane.addPrimitive(mesh(QUAD, QUAD_FACES, material).listPrimitives()[0]);
	}
	scene
		.addChild(doc.createNode().setMesh(cube).addChild(lamp("point", 79.5)))
		.addChild(doc.createNode().setMesh(cube).setTranslation([0, 1, 0]))
		.addChild(doc.createNode().setMesh(pane))
		.addChild(lamp("directional", 3));
	expect(await measure(await glb())).toMatchObject({
		triangles: 30,
		drawCalls: 6,
		gpuBytes: CUBE_BYTES + 3 * QUAD_BYTES,
		lights: [
			{ type: "point", intensity: 79.5 },
			{ type: "directional", intensity: 3 },
		],
		extensions: ["KHR_lights_punctual"],
		bounds: { min: [-1, -1, -0.5], max: [1, 2, 0.5] },
	});
});

test("counts an animated mesh exactly, and leaves the keyframes out of the GPU bytes", async () => {
	const { doc, scene, buffer, attribute, mesh, glb } = model();
	const node = doc.createNode().setMesh(mesh(CORNERS, FACES));
	const times = doc
		.createAccessor()
		.setType("SCALAR")
		.setArray(new Float32Array([0, 1]))
		.setBuffer(buffer);
	const sampler = doc
		.createAnimationSampler()
		.setInput(times)
		.setOutput(attribute("VEC3", [0, 0, 0, 0, 1, 0]));
	const channel = doc.createAnimationChannel().setTargetNode(node).setTargetPath("translation").setSampler(sampler);
	doc.createAnimation("Lift").addSampler(sampler).addChannel(channel);
	scene.addChild(node);
	expect(await measure(await glb())).toMatchObject({
		triangles: 12,
		drawCalls: 1,
		gpuBytes: CUBE_BYTES,
		clips: ["Lift"],
	});
});

test("counts a rigged mesh exactly, and places it by its joints and not by its node", async () => {
	const { doc, scene, buffer, attribute, mesh, glb } = model();
	const joints = doc
		.createAccessor()
		.setType("VEC4")
		.setArray(new Uint8Array(Array(8).fill([0, 1, 0, 0]).flat()))
		.setBuffer(buffer);
	// The first joint holds the 4 bottom corners, and the 4 top corners follow both joints equally.
	const weights = [...Array(4).fill([1, 0, 0, 0]), ...Array(4).fill([0.5, 0.5, 0, 0])].flat();
	const cube = mesh(CORNERS, FACES);
	cube.listPrimitives()[0].setAttribute("JOINTS_0", joints).setAttribute("WEIGHTS_0", attribute("VEC4", weights));

	const base = doc.createNode();
	const tip = doc.createNode();
	// Undoes the armature, so a joint at the armature's origin leaves the cube where it was modelled.
	const inverse = [0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, -2.5, 0, 0, 1];
	const skin = doc
		.createSkin()
		.addJoint(base)
		.addJoint(tip)
		.setInverseBindMatrices(attribute("MAT4", [...inverse, ...inverse]));
	const armature = doc.createNode().setScale([2, 2, 2]).setTranslation([5, 0, 0]);
	armature.addChild(base.addChild(tip)).addChild(doc.createNode().setMesh(cube).setSkin(skin));
	scene.addChild(armature);
	// The armature doubles this to 1 m, and half of the weight then lifts the top by 0.5 m.
	tip.setTranslation([0, 0.5, 0]);

	expect(await measure(await glb())).toMatchObject({
		triangles: 12,
		drawCalls: 1,
		// Eight vertices with four joint indices of 1 byte and four weights of 4 bytes.
		gpuBytes: CUBE_BYTES + 8 * (4 + 16),
		skins: 1,
		bounds: { min: [-0.5, 0, -0.5], max: [0.5, 1.5, 0.5] },
	});
});

test.each<[mode: keyof typeof Primitive.Mode, indices: number[], triangles: number]>([
	["TRIANGLES", [0, 1, 2, 2, 1, 3], 2],
	["TRIANGLE_STRIP", [0, 1, 2, 3], 2],
	["TRIANGLE_FAN", [0, 1, 3, 2], 2],
	["LINES", [0, 1, 1, 3, 3, 2], 0],
	["LINE_STRIP", [0, 1, 3, 2], 0],
	["POINTS", [0, 1, 2, 3], 0],
])("counts the triangles of a quad drawn as %s, with and without an index", async (mode, indices, triangles) => {
	const { doc, scene, mesh, glb } = model();
	const positions = indices.flatMap((vertex) => QUAD.slice(vertex * 3, vertex * 3 + 3));
	const quads = [mesh(QUAD, indices), mesh(positions, [])];
	quads[1].listPrimitives()[0].setIndices(null);
	for (const quad of quads) {
		quad.listPrimitives()[0].setMode(Primitive.Mode[mode] as GLTF.MeshPrimitiveMode);
		scene.addChild(doc.createNode().setMesh(quad));
	}
	expect(await measure(await glb())).toMatchObject({ triangles: 2 * triangles, drawCalls: 2 });
});

test("counts the shape keys of a mesh in the GPU bytes", async () => {
	const { doc, scene, attribute, mesh, glb } = model();
	const cube = mesh(CORNERS, FACES);
	const target = doc.createPrimitiveTarget().setAttribute("POSITION", attribute("VEC3", CORNERS));
	cube.listPrimitives()[0].addTarget(target);
	scene.addChild(doc.createNode().setMesh(cube));
	expect(await measure(await glb())).toMatchObject({ gpuBytes: CUBE_BYTES + 96 });
});

test("measures only the scene that the file opens with", async () => {
	const { doc, scene, mesh, glb } = model();
	scene.addChild(doc.createNode().setMesh(mesh(CORNERS, FACES)));
	const shown = doc.createScene().addChild(doc.createNode().setMesh(mesh(QUAD, QUAD_FACES)));
	doc.getRoot().setDefaultScene(shown);
	expect(await measure(await glb())).toMatchObject({
		triangles: 2,
		drawCalls: 1,
		gpuBytes: QUAD_BYTES,
		bounds: { min: [-1, -1, 0], max: [1, 1, 0] },
	});
});

const LAMP: Measurement = {
	fileBytes: 9_000_000,
	triangles: 300_000,
	drawCalls: 3,
	textures: [
		[1024, 512],
		[4, 4],
	],
	gpuBytes: 2_796_288,
	lights: [
		{ type: "point", intensity: 79.577 },
		{ type: "directional", intensity: 3 },
	],
	clips: ["Lift", "Turn"],
	skins: 1,
	extensions: ["KHR_lights_punctual"],
	bounds: { min: [-1, 0, -0.5], max: [1, 2.5, 0.5] },
};

test("prints every number, and each problem on its own line", () => {
	expect(table(LAMP).split("\n")).toEqual([
		"file bytes  9,000,000",
		"triangles   300,000",
		"draw calls  3",
		"textures    2: 1024x512, 4x4",
		"GPU bytes   2,796,288 (estimate)",
		"lights      2: point 79.577, directional 3",
		"clips       2: Lift, Turn",
		"skins       1",
		"extensions  1: KHR_lights_punctual",
		"size        2 x 2.5 x 1 m",
		"bounds      -1, 0, -0.5 to 1, 2.5, 0.5",
		"as object   PROBLEM file bytes: 9,000,000 is over the limit of 8,388,608",
		"as object   PROBLEM triangles: 300,000 is over the limit of 250,000",
		"as diorama  within the limits",
	]);
});

test("reports a model with no triangle as a problem, and prints no size for it", async () => {
	const { glb } = model();
	const lines = table(await measure(await glb())).split("\n");
	expect(lines.slice(-3)).toEqual([
		"extensions  0",
		"as object   PROBLEM triangles: the model has none",
		"as diorama  PROBLEM triangles: the model has none",
	]);
});

test.each(["object", "diorama"] as const)("names each limit of kind %s that a model breaks", (kind) => {
	const { blobBytes, triangles, drawCalls, gpuBytes, texture } = LIMITS.piece[kind];
	const heaviest: Measurement = {
		...LAMP,
		fileBytes: blobBytes,
		triangles,
		drawCalls,
		gpuBytes,
		textures: [[texture, texture]],
	};
	expect(problems(heaviest, kind)).toEqual([]);

	const tooHeavy: Measurement = {
		...LAMP,
		fileBytes: blobBytes + 1,
		triangles: triangles + 1,
		drawCalls: drawCalls + 1,
		gpuBytes: gpuBytes + 1,
		textures: [
			[4, 4],
			[64, texture + 1],
		],
	};
	const names = problems(tooHeavy, kind).map((problem) => problem.split(":")[0]);
	expect(names).toEqual(["file bytes", "triangles", "draw calls", "GPU bytes", "texture side"]);
});
