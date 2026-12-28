/** Fails when git tracks a model or a secret. The repo is public, so a push would publish it for good. */
import { execFileSync } from "node:child_process";

// Blender keeps backups of `piece.blend` as `piece.blend1`, `piece.blend2`, and so on.
const FORBIDDEN = /\.(glb|gltf|blend\d*)$|(^|\/)\.(env|dev\.vars)[^/]*$/i;

const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0");
const found = tracked.filter((path) => FORBIDDEN.test(path));
if (found.length > 0) {
	console.error(`Remove these files from git:\n${found.join("\n")}`);
	process.exit(1);
}
