import { defineConfig } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "museum",
		compatibilityDate: "2026-12-17",
		entrypoint,
		assets: { notFoundHandling: "404-page", runWorkerFirst: ["/api/*"] },
	},
});
