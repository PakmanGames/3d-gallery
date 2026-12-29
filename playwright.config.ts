import { defineConfig } from "@playwright/test";

/**
 * The browsers run in this container on every machine, so no test depends on what a machine has installed.
 * The tag must match the version of @playwright/test, or the browsers are not found.
 */
const IMAGE =
	"mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199";

const site = "http://localhost:4300";
const browsers = "127.0.0.1:4301";

export default defineConfig({
	testDir: "e2e",
	use: {
		baseURL: site,
		// The tests and the site run on the host, and the container reaches the site through this connection.
		connectOptions: { wsEndpoint: `ws://${browsers}`, exposeNetwork: "<loopback>" },
	},
	projects: [
		{ name: "chromium", use: { browserName: "chromium" } },
		{ name: "webkit", use: { browserName: "webkit" } },
		{ name: "firefox", use: { browserName: "firefox" } },
	],
	webServer: [
		{ command: "pnpm build && pnpm preview --port 4300 --strictPort", url: site },
		{
			// The container gets Playwright from node_modules, so it needs no download.
			command: [
				"docker run --rm --init --ipc=host --name museum-playwright",
				`--publish ${browsers}:4301 --volume ./node_modules:/node_modules:ro`,
				`${IMAGE} node /node_modules/@playwright/test/cli.js run-server --host 0.0.0.0 --port 4301`,
			].join(" "),
			url: `http://${browsers}`,
			timeout: 300_000,
			// The default, SIGKILL, ends the docker command and leaves the container running.
			// Playwright's server answers SIGTERM by closing an open browser and then stays up. SIGINT ends it.
			gracefulShutdown: { signal: "SIGINT", timeout: 10_000 },
		},
	],
});
