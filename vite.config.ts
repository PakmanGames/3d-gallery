import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	// three.js hands every scene, renderer, and loader to a `__THREE_DEVTOOLS__` listener.
	// A browser extension could take the decrypted models that way, so the build removes the hook.
	define: { __THREE_DEVTOOLS__: "undefined" },
	// The unit tests run in Node. With this plugin, each run would also start the Workers runtime, which takes port 9229
	// and locks the local state in .cloudflare/, so two runs at once would fail.
	plugins: process.env.VITEST ? [] : [cloudflare()],
	test: { include: ["**/*.test.ts"], exclude: ["**/node_modules/**", ".scratch/**"] },
});
