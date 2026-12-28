/** The owner's command-line tool: `pnpm museum <command>`. */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { measure, table } from "./measure.ts";

const [command, ...files] = process.argv.slice(2);
if (command !== "measure" || files.length === 0) {
	console.error("Usage: pnpm museum measure <file.glb>...");
	process.exit(1);
}
for (const file of files) {
	try {
		// pnpm runs this script from the repo root, and INIT_CWD holds the folder where the command was typed.
		const glb = await readFile(resolve(process.env.INIT_CWD ?? "", file));
		console.log(`${file}\n${table(await measure(glb))}\n`);
	} catch (error) {
		console.error(`${file}: ${(error as Error).message}`);
		process.exitCode = 1;
	}
}
