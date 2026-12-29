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

## PR1 step 2: museum measure and the placeholder cubes

Measured on 2026-12-28 on the development Mac, an Apple M4 Pro, with Blender 5.3.1.
This step installed `@gltf-transform/core` and `@gltf-transform/extensions` at 4.5.1.

### Run time of `museum measure`

| Metric | Probe | Baseline | Fails over |
| --- | --- | --- | --- |
| Run time on a generated 63.05 MiB model | `time pnpm museum measure` | 0.49 s | 30 s |
| Run time on a generated 63.05 MiB model with a rig | `time pnpm museum measure` | 0.78 s | 30 s |

Each baseline is the median of 7 runs.
The ranges were 0.48 s to 0.50 s and 0.75 s to 0.79 s.
A 776-byte cube took 0.10 s, so most of the time is work on the model.
The first model is one grid of 2,358,792 triangles, and the second is one grid of 1,737,248 triangles in which each vertex follows four joints.
Neither has a texture.
Neither is the slowest file of its size.
Without normals and UVs the same bytes hold more triangles, and the medians were then 0.67 s for a grid of 3,672,050 triangles and 1.03 s for a rigged grid of 2,358,792.
Geometry sets the run time, because `measure` moves every rigged vertex with its joints, visits every index to find the bounds, and reads only the header of a texture (inferred).
In one CPU profile of the first model, the bounds took 339 ms of 437 ms.

### Placeholder cubes

`pnpm cubes` made all ten cubes in 7.6 s.
A second run wrote byte-identical `.glb` files.

| Cube | File bytes | Triangles | Draw calls | GPU bytes, estimated | As an `object` |
| --- | --- | --- | --- | --- | --- |
| `cube-01` | 6,156 | 72 | 2 | 4,080 | within the limits |
| `cube-02` | 70,772 | 1,772 | 2 | 68,680 | within the limits |
| `cube-03` | 114,852 | 2,932 | 2 | 112,760 | within the limits |
| `cube-04` | 14,960 | 312 | 2 | 12,880 | within the limits |
| `cube-05` | 62,412 | 1,552 | 2 | 60,320 | within the limits |
| `cube-06` | 95,532 | 2,432 | 2 | 93,440 | within the limits |
| `cube-07` | 7,680 | 112 | 2 | 5,600 | within the limits |
| `cube-08` | 149,936 | 3,872 | 2 | 147,840 | within the limits |
| `cube-09` | 104,652 | 2,672 | 2 | 102,560 | within the limits |
| `cube-10` | 79,772 | 1,992 | 2 | 77,680 | within the limits |

### Export settings

A test scene was exported with the settings in [the export guide](export-from-blender.md), and once more in Standard mode.

| Lighting Mode | Point light, 1000 W | Sun, strength 3 |
| --- | --- | --- |
| Unitless | 79.577 | 3 |
| Standard | 54,351.413 | 2,049 |

The World colour, the area light, the hair, and the Grease Pencil object left no geometry and no light in the file.
The procedural material became plain white, and the fog became a solid box.
A mesh with a Bevel modifier lost its shape keys, and a mesh with no modifier kept them.
