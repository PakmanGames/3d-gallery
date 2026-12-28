/** Counts what one model costs to show, and compares the counts with the limits for each kind of piece. */
import {
	type Accessor,
	type bbox,
	type Document,
	getBounds,
	ImageUtils,
	NodeIO,
	Primitive,
	type Scene,
	type vec2,
} from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRLightsPunctual, type Light } from "@gltf-transform/extensions";
import { LIMITS } from "../src/shared/limits.ts";

type Kind = keyof typeof LIMITS.piece;

export interface Measurement {
	fileBytes: number;
	triangles: number;
	drawCalls: number;
	textures: vec2[];
	/** An estimate. No browser reports what a model takes on the GPU. */
	gpuBytes: number;
	lights: { type: string; intensity: number }[];
	clips: string[];
	skins: number;
	extensions: string[];
	bounds: bbox;
}

/** Rejects with a message for the owner when the file cannot be measured. */
export async function measure(glb: Uint8Array): Promise<Measurement> {
	// The header is three numbers: the letters "glTF", the version, and the length of the whole file.
	// glTF Transform does not compare that length, and its error for a cut-off file does not name the cause.
	const header = new DataView(glb.buffer, glb.byteOffset, glb.length);
	if (glb.length < 12 || header.getUint32(0, true) !== 0x46546c67) throw new Error("not a .glb file");
	const length = header.getUint32(8, true);
	if (glb.length < length) throw new Error(`cut off after ${format(glb.length)} of ${format(length)} bytes`);

	const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
	const source = await io.binaryToJSON(glb);
	const extensions = source.json.extensionsUsed ?? [];
	const compression = extensions.find((name) => /draco|meshopt/.test(name));
	if (compression) throw new Error(`compressed with ${compression}, which docs/export-from-blender.md keeps off`);

	const doc = await io.readJSON(source);
	const root = doc.getRoot();
	// three.js shows only this scene, so another scene in the file costs nothing to draw.
	const scene = root.getDefaultScene() ?? root.listScenes()[0];
	if (!scene) throw new Error("no scene in the file");

	let triangles = 0;
	let drawCalls = 0;
	const lights: Measurement["lights"] = [];
	// Two nodes can draw one mesh, and the GPU then holds its data once.
	const uploaded = new Set<Accessor>();
	scene.traverse((node) => {
		const light = node.getExtension<Light>(KHRLightsPunctual.EXTENSION_NAME);
		if (light) lights.push({ type: light.getType(), intensity: light.getIntensity() });

		for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
			const material = primitive.getMaterial();
			// three.js draws the back and then the front of a transparent double-sided material.
			// Blender exports a material as double-sided unless Backface Culling is on.
			drawCalls += material?.getAlphaMode() === "BLEND" && material.getDoubleSided() ? 2 : 1;
			triangles += countTriangles(primitive);

			const targets = primitive.listTargets().flatMap((target) => target.listAttributes());
			for (const accessor of [primitive.getIndices(), ...primitive.listAttributes(), ...targets]) {
				if (accessor) uploaded.add(accessor);
			}
		}
	});

	let gpuBytes = 0;
	for (const accessor of uploaded) gpuBytes += accessor.getByteLength();
	const textures = root.listTextures().map((texture) => {
		const image = texture.getImage();
		const size = texture.getSize();
		const bytes = image && ImageUtils.getVRAMByteLength(image, texture.getMimeType());
		if (!size || !bytes) throw new Error(`Texture "${texture.getName()}" is not an image that can be measured`);
		gpuBytes += bytes;
		return size;
	});

	// Last, because it changes the meshes that are counted above.
	poseSkins(doc, scene);
	return {
		fileBytes: glb.length,
		triangles,
		drawCalls,
		textures,
		gpuBytes,
		lights,
		clips: root.listAnimations().map((clip) => clip.getName()),
		skins: root.listSkins().length,
		extensions,
		bounds: getBounds(scene),
	};
}

/**
 * Swaps each skinned mesh for a plain one, with every vertex where its joints put it.
 * glTF ignores the transform of a node that has a skin, because the joints already carry it, but `getBounds` applies it.
 */
function poseSkins(doc: Document, scene: Scene): void {
	scene.traverse((node) => {
		const mesh = node.getMesh();
		const skin = node.getSkin();
		if (!mesh || !skin) return;
		const inverses = skin.getInverseBindMatrices();
		const moveWithJoint = skin.listJoints().map((joint, i) => {
			const world = joint.getWorldMatrix();
			const inverse = inverses?.getElement<number[]>(i, []);
			return (point: number[]) => transform(world, inverse ? transform(inverse, point) : point);
		});

		const posed = doc.createMesh();
		for (const primitive of mesh.listPrimitives()) {
			const positions = primitive.getAttribute("POSITION");
			const joints = primitive.getAttribute("JOINTS_0");
			const weights = primitive.getAttribute("WEIGHTS_0");
			if (!positions || !joints || !weights) {
				throw new Error(`Mesh "${mesh.getName()}" has a skin, so it needs positions, joints, and weights`);
			}
			const points = new Float32Array(positions.getCount() * 3);
			for (let vertex = 0; vertex < positions.getCount(); vertex++) {
				const position = positions.getElement<number[]>(vertex, []);
				const weight = weights.getElement<number[]>(vertex, []);
				joints.getElement<number[]>(vertex, []).forEach((joint, i) => {
					const [x, y, z] = moveWithJoint[joint](position);
					points[vertex * 3] += weight[i] * x;
					points[vertex * 3 + 1] += weight[i] * y;
					points[vertex * 3 + 2] += weight[i] * z;
				});
			}
			const accessor = doc.createAccessor().setType("VEC3").setArray(points);
			posed.addPrimitive(doc.createPrimitive().setIndices(primitive.getIndices()).setAttribute("POSITION", accessor));
		}
		node.setMesh(null);
		scene.addChild(doc.createNode().setMesh(posed));
	});
}

function transform(m: number[], [x, y, z]: number[]): number[] {
	return [0, 1, 2].map((row) => m[row] * x + m[row + 4] * y + m[row + 8] * z + m[row + 12]);
}

function countTriangles(primitive: Primitive): number {
	const vertices = (primitive.getIndices() ?? primitive.getAttribute("POSITION"))?.getCount() ?? 0;
	switch (primitive.getMode()) {
		case Primitive.Mode.TRIANGLES:
			return vertices / 3;
		case Primitive.Mode.TRIANGLE_STRIP:
		case Primitive.Mode.TRIANGLE_FAN:
			return vertices - 2;
		default:
			return 0;
	}
}

export function problems(measured: Measurement, kind: Kind): string[] {
	const limit = LIMITS.piece[kind];
	const checks: [name: string, value: number, limit: number][] = [
		["file bytes", measured.fileBytes, limit.blobBytes],
		["triangles", measured.triangles, limit.triangles],
		["draw calls", measured.drawCalls, limit.drawCalls],
		["GPU bytes", measured.gpuBytes, limit.gpuBytes],
		["texture side", Math.max(0, ...measured.textures.flat()), limit.texture],
	];
	const found = checks
		.filter(([, value, limit]) => value > limit)
		.map(([name, value, limit]) => `${name}: ${format(value)} is over the limit of ${format(limit)}`);
	if (measured.triangles === 0) found.push("triangles: the model has none");
	return found;
}

/** The table that `museum measure` prints, with each problem on its own line. */
export function table(measured: Measurement): string {
	const { min, max } = measured.bounds;
	const list = (items: string[]) => (items.length === 0 ? "0" : `${items.length}: ${items.join(", ")}`);
	const rows = [
		["file bytes", format(measured.fileBytes)],
		["triangles", format(measured.triangles)],
		["draw calls", format(measured.drawCalls)],
		["textures", list(measured.textures.map((size) => size.join("x")))],
		["GPU bytes", `${format(measured.gpuBytes)} (estimate)`],
		["lights", list(measured.lights.map((light) => `${light.type} ${format(light.intensity)}`))],
		["clips", list(measured.clips)],
		["skins", format(measured.skins)],
		["extensions", list(measured.extensions)],
	];
	// The bounds of a model with no mesh are infinite.
	if (Number.isFinite(min[0])) {
		rows.push(["size", `${max.map((value, axis) => format(value - min[axis])).join(" x ")} m`]);
		rows.push(["bounds", `${min.map(format).join(", ")} to ${max.map(format).join(", ")}`]);
	}
	for (const kind of Object.keys(LIMITS.piece) as Kind[]) {
		const found = problems(measured, kind);
		if (found.length === 0) rows.push([`as ${kind}`, "within the limits"]);
		for (const problem of found) rows.push([`as ${kind}`, `PROBLEM ${problem}`]);
	}
	return rows.map(([name, value]) => `${name.padEnd(12)}${value}`).join("\n");
}

function format(value: number): string {
	return value.toLocaleString("en");
}
