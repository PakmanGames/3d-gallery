# Measurements

Each step of [the plan](plan.md) adds its numbers at the end of this file.
No earlier entry is ever edited.

## PR1 step 1: toolchain, CI, guards, and limits

Measured on 2026-12-28 on the development Mac, an Apple M4 Pro.

### Pinned versions

`npm view` gave these versions on 2026-12-28.
None differs from the stack table in [the design document](design.md).

| Package | Version | Installed |
| --- | --- | --- |
| `vite` | 8.4.6 | Now |
| `typescript` | 7.1.2 | Now |
| `@biomejs/biome` | 2.6.12 | Now |
| `@cloudflare/vite-plugin` | 2.2.3 | Now |
| `cf` | 1.4.0 | Now |
| `vitest` | 5.1.2 | Now |
| `@playwright/test` | 1.66.1 | Now |
| `@cloudflare/vitest-plugin` | 1.13.2 | By the step that first uses it |
| `three` | 0.188.0 | By the step that first uses it |
| `camera-controls` | 3.1.2 | By the step that first uses it |
| `@gltf-transform/core` | 4.5.1 | By the step that first uses it |
| `ktx` binary, from its GitHub releases | 4.4.2 | By the step that first uses it |

The design document names only a major version for the runtime, so these pins are new.

| Part | Version | Where it is pinned |
| --- | --- | --- |
| Node | 24.24.0 | `pnpm-lock.yaml` |
| pnpm | 12.31.0 | `packageManager` in `package.json` |
| `@types/node` | 24.19.5 | `package.json` |
| Playwright container | `v1.66.1-noble`, by digest | `playwright.config.ts` |

`cf` 1.4.0 and Vite plugin 2.2.3 built the empty Worker, so the fallback to plugin 1 and Wrangler 4 was not needed.

### Initial script

| Metric | Probe | Baseline | Fails over |
| --- | --- | --- | --- |
| Gzip bytes of the initial script | `pnpm size` | 391 | 300,000 |

`src/app/main.ts` is empty, so all 391 bytes are the module preload helper that Vite adds to every page.
