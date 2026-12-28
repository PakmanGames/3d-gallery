# Implementation plan for the 3D gallery

This plan takes the repo from empty to a public, walkable 3D museum that shows 10 encrypted pieces.
[The design document](design.md) explains what is built and why.
This document is the checklist, with one section per PR in landing order and one subsection per step.
Nothing here is implemented yet.

## How to use this plan

The work is 9 PRs that hold 25 steps.
A step is one commit, and its heading is the commit title.
Work one step at a time, in order.
Check a box only when the thing it names is true on that step's commit.
A step is verified when its unit, live, and perf boxes are all checked.
Tests alone do not verify a step.
A PR is ready to merge when every one of its steps is verified.

- A **unit** box names behaviour that an automated test asserts.
- A **live** box drives the real surface, a browser or a phone or a deployed Worker, with one scenario and one pass condition.
- A **perf** box names a metric, the probe that reads it, the baseline, and the number that fails.
  Measure the baseline on the commit before the step, and record both numbers in `docs/measurements.md`.
  A sentence that starts "Also record" is a measurement to write down, not a gate.
- **Owner review** means the step changes how the museum looks or responds.
  The owner reviews once per PR, on its Preview URL, before merge.
  Every push updates that Preview, so an earlier look at any step is possible and never required.
- **Owner action** means the step needs something only the owner can do, such as walking on a real phone or publishing a real piece.

The real models do not exist yet.
Generated models and plain grey boxes stand in for them, so only PR6 and PR9 wait for a real model.
Ten numbered cubes made in Blender stand in for the pieces themselves, and "Placeholder cubes" says where they are used.

Timings are measured on the development Mac's GPU or on real phones, never in CI.
Before the first step of each PR, sketch its types and signatures against the shapes in the design document.
Each PR title and each step heading follows `type(scope): subject`.

## PRs in landing order

| Id | Title | Steps | Depends on | Owner |
| --- | --- | --- | --- | --- |
| PR1 | `chore(repo): add toolchain, CI, guards, and museum measure` | 2 | none | |
| PR2 | `feat(pipeline): deliver one encrypted piece from disk to browser` | 5 | PR1 | Action |
| PR3 | `chore(deploy): add Previews, production, publish, and verify` | 2 | PR2 | Action |
| PR4 | `feat(museum): add a walkable building for desktop and phones` | 5 | PR3 | Action and review |
| PR5 | `feat(exhibits): add bays, mounted pieces, and streaming` | 4 | PR4 | Action and review |
| PR6 | `chore(gate): test two real pieces on real phones and lock limits` | 1 | PR5 | Action |
| PR7 | `feat(nav): add static pages, deep links, and the index` | 3 | PR5 | Review |
| PR8 | `feat(inspect): add inspect mode, context recovery, and reduced motion` | 2 | PR7 | Review |
| PR9 | `chore(launch): publish ten real pieces and go live` | 1 | PR6, PR8 | Action |

## Dependency graph

Each line reads "the PRs on the left must land before the PR on the right".

```
PR1 -> PR2 -> PR3 -> PR4 -> PR5
PR5 -> PR6
PR5 -> PR7 -> PR8
PR6, PR8 -> PR9
```

The plan is one chain that forks once, after PR5.
One set of PRs can be open at the same time.

- PR6 with PR7 and PR8.

The files that each PR may touch are listed in its steps.
Two PRs that can be open together never list the same file.
`.scratch/tools/plan-check.mjs` checks that claim, and checks that the table, the graph, and the sections name the same dependencies.

PR4 lists no file that PR3 lists.
Work on PR4 can therefore start while PR3 waits for the Cloudflare setup.
PR4 still merges after PR3, because its phone checks need a Preview.

Three kinds of file are left out of the lists because many steps touch them.

- `package.json` and `pnpm-lock.yaml`.
  PR1 installs the toolchain, and each later step adds its own scripts and the packages it first uses.
- Unit test files, which sit beside their sources.
- `docs/measurements.md`, which is append-only.

## Owner actions and decisions

Each item has a default unless it says otherwise, so no PR waits on an answer that has one.

The actions that need a real model are deferred to PR6 and PR9.

- PR6 needs rows 1, 2, 13, 14, and 17 for the first finished object and the first finished diorama.
- PR9 needs rows 1, 2, 14, 17, and 18 for the other eight pieces.
- Rows 3, 4, 15, and 16 are also about the models, and each has a default that stands until the owner changes it.
- The export guide lands in PR1, so the owner can build each model to fit the limits.

No other row waits for a model.

| # | Decision or action | Default | Needed by |
| --- | --- | --- | --- |
| 1 | Run `museum measure` on each exported model when it is finished, and commit the numbers. | No default. This is the first look anyone gets at a real model. | PR6 for the two gate pieces, PR9 for the rest |
| 2 | Build the pieces in Blender to fit `docs/export-from-blender.md`. A World or HDRI background, procedural materials, fog, hair, and area lights do not survive export. Staging refuses glass (transmission) materials. It never reduces geometry, so a piece over the triangle or draw-call limit must be decimated or joined by hand. | Bake lighting into textures for dioramas, and model each backdrop as a mesh that is open toward the viewer. | Starts when PR1 lands the guide. The two gate pieces by PR6, the rest by PR9. |
| 3 | Which pieces animate, and whether animation must play. | No piece animates in version 1. If a measured model has a clip worth playing, add one PR after PR5. | PR6 |
| 4 | Texture cap for display copies. `museum measure` prints each piece's texture sizes. A lower cap makes a stolen copy worth less and a visitor's copy less sharp. | 2048 px | PR6 |
| 5 | Cloudflare setup. Create the account. Finish the R2 checkout, which asks for payment details even at $0. Finish the Zero Trust setup for Access, which asks for a team name and payment details even on its free plan. Log in with `cf` on the Mac. Add the deploy token to GitHub. | Workers Free. Move to Paid at $5 a month when Error 1027 or 1102 appears in the logs. | PR3 |
| 6 | Reference phones. | One older iPhone and one mid-range Android phone. | PR3 |
| 7 | Install the `ktx` binary on the Mac from the KTX-Software release page. Homebrew has no formula for it. | No default. Staging cannot make display copies without it. | PR2 |
| 8 | Case size for dioramas. PR4 draws it and PR5 lets you walk past it. Walk the scene-in-a-box prototype first. | About 3 m wide | PR5 |
| 9 | The key that frees the mouse while it is held, and whether walking stops too. The look control is decided, and it is a locked mouse with a menu on Esc. | C, and walking stops with the view. After Alt, Control, or Shift, Firefox often needs an extra click. | PR4 |
| 10 | Phone walking. | Tap-to-go, no joystick. | PR4 |
| 11 | Master key. Run `scripts/cloud-setup.sh production`. It generates the key, writes it to the git-ignored file `.dev.vars.content`, and never prints it. Copy that line into a password manager. | No default. | PR3 |
| 12 | Museum title, artist name, copyright line, takedown contact, and site address. | No default for the first four. Staging writes the copyright line into every file. The site address is the production `workers.dev` address until PR9 sets the domain. | PR3 |
| 13 | The two pieces for the phone gate. For each, write `piece.json`, render a poster, and choose `object` or `diorama`. | The first finished object and the first finished diorama. | PR6 |
| 14 | Blender view transform. | Approve each piece under Khronos PBR Neutral, so the website can match it. | PR6 for the gate pieces, PR9 for the rest |
| 15 | Poster size and watermark. | 1600 px on the long side, no watermark. | PR6 |
| 16 | A small signature detail inside each model. | None. | PR6 for the gate pieces, PR9 for the rest |
| 17 | Back up the `.blend` file and the exact exported `.glb` of every published piece. The hash in git is evidence only while that file exists, and key rotation publishes from it again. | No default. | From PR6 |
| 18 | The other eight pieces: `piece.json`, poster, kind, and bay order for each. | Bay order follows the listing order. | PR9 |
| 19 | Domain name. Its DNS must be on Cloudflare. A domain costs about $10 to $15 a year (guess). | No default. | PR9 |
| 20 | Go live. Switch Access from all traffic to Previews only, and set the WAF rule. | No default. | PR9 |
| 21 | Open the site to the public while some bays still hold grey boxes or placeholder cubes. | No. The site stays behind sign-in until ten real pieces are published. | PR9 |
| 22 | What Esc does in inspect. | It returns to the walk. A second Esc opens the menu. | PR8 |
| 23 | How mouse look starts. The other choice is a start card with an Enter button and the controls. | No start screen. The museum opens at once, and the first click on the view locks the mouse. | PR4 |
| 24 | The look of the grey box in a bay with no piece. | Plain grey, as wide and as deep as the bay's solid area, 1 m tall. | PR4 |
| 25 | Try the mouse lock by hand in Chrome, Safari, and Firefox. No automated test can lock the mouse in Safari or reliably press the real Esc key. | No default. PR4 step 4 lists the checks. | PR4 |

## Placeholder cubes

The owner asked for ten plain cubes, numbered 1 to 10 and made in Blender, to stand in for the pieces until the real models exist.

- PR1 step 2 adds `scripts/placeholder-cubes.py`, which Blender runs without a window.
  It writes `cube-01` to `cube-10`, each as a `.blend` file, a `.glb` file, and a poster render, to the git-ignored folder `models/cubes/`.
  It exports with the settings of `docs/export-from-blender.md`, so the cubes also test the export guide.
- PR5 step 4 stages and publishes the cubes as the museum's own pieces, through the real-content path.
  `pnpm dev:content` and locked production then show cubes 1 to 10.
- Tests, `pnpm dev`, and Previews keep the generated fixtures, because a cube covers neither a diorama nor a limit.
- PR6 and PR9 still wait for real models, because a cube cannot show what a real piece costs on a phone.
  Each real piece replaces the cube in its bay.

## PR1 chore(repo): add toolchain, CI, guards, and museum measure

- [ ] Depends on: nothing.
- [ ] Result when merged: `pnpm dev` serves a titled page, CI is green, and `pnpm museum measure` reports on any `.glb` file.

### Step 1: `chore(repo): add toolchain, CI, guards, and limits`

- [x] Files: `package.json`, `pnpm-lock.yaml`, `biome.json`, `tsconfig.json`, `tsconfig.*.json`, `pnpm-workspace.yaml`, `vite.config.ts`, `cloudflare.config.ts`, `index.html`, `public/404.html`, `src/app/main.ts`, `src/worker/index.ts`, `src/shared/limits.ts`, `scripts/guard-no-artwork.ts`, `scripts/size.ts`, `playwright.config.ts`, `e2e/site.spec.ts`, `.github/workflows/ci.yml`, `.github/actions/setup/action.yml`, `.gitignore`, `docs/measurements.md`.
- [x] Change: an empty Vite site and an empty Worker that build, lint, test, and run locally on exact pinned versions.
  `vite.config.ts` defines `__THREE_DEVTOOLS__` as `undefined` from the first commit.
  `src/shared/limits.ts` holds the provisional limits from the design document.
  `biome.json` enforces the module table's import rules with `noRestrictedImports`, and with `noNodejsModules` for bare Node names such as `fs`.
  Playwright runs inside one pinned container image.
  A guard fails CI when a `.glb`, a `.gltf`, a `.blend`, a `.env` file, or a `.dev.vars` file with any suffix is tracked.
- [x] Before pinning: run `npm view` for every package in the design document's stack table and pin what is current that day.
  If `cf` 1.x or Vite plugin 2 fails to build an empty Worker, switch to Vite plugin 1 with Wrangler 4 and record the switch in `docs/measurements.md`.
- [ ] Result you see: `pnpm dev` serves a titled page, and CI is green on the first push.
- [x] Unit: the guard rejects a planted `.glb`, `.blend`, `.env`, `.env.local`, `.dev.vars`, and `.dev.vars.content`.
  A planted import from `src/shell` to `src/exhibits` fails lint.
- [x] Live: on the built site under local preview, `GET /` returns 200, `GET /nope` returns status 404 with the 404 page body, and `GET /api/nope` returns a JSON 404.
- [x] Perf: gzip bytes of the initial script.
  Probe: `scripts/size.ts` in CI.
  Baseline: this step sets it.
  Fails over 300,000 bytes.

### Step 2: `feat(cli): add museum measure`

- [x] Files: `cli/museum.ts`, `cli/measure.ts`, `src/shared/limits.ts`, `scripts/placeholder-cubes.py`, `.gitignore`, `docs/export-from-blender.md`.
- [x] Change: `pnpm museum measure <file.glb>` reads one model and prints triangles, draw calls, textures and their sizes, estimated GPU bytes, lights and their intensities, animation clips, skins, extensions, bounds, and a verdict against the provisional limits.
  It writes nothing.
  The export guide lists the Blender exporter settings, with Lighting Mode set to Unitless, what does not survive export, and what staging will refuse.
  It also points to the limits in `src/shared/limits.ts`, because the models do not exist yet and are built to fit them, and it says that PR5 and PR6 may still lower them.
  `pnpm cubes` runs `scripts/placeholder-cubes.py` in Blender without a window and writes the ten placeholder cubes to the git-ignored folder `models/cubes/`.
  The script exports with the settings of the guide.
- [x] Result you see: one table per file, with each problem on its own line.
- [x] Unit: the counts are exact on generated models: a cube, a textured mesh, a lit scene, and an animated mesh.
- [x] Live: the command runs from a shell on three generated models in a temporary folder: a cube, a lit scene, and a mesh over the triangle limit.
  Pass: each run prints one table, the third names the triangle limit as a problem, and the repo holds no new file.
  The command also runs on each of the ten cubes that Blender wrote, and each verdict passes the limits for an `object`.
- [x] Perf: run time on a generated 63 MiB model.
  Probe: `time`.
  Baseline: this step sets it.
  Fails over 30 s.

## PR2 feat(pipeline): deliver one encrypted piece from disk to browser

- [ ] Depends on: PR1.
- [ ] Result when merged: `pnpm dev` shows one optimised fixture model that travelled encrypted from the simulated bucket through the Worker.

### Step 1: `feat(shared): add container codec, key derivation, and manifest schema`

- [ ] Files: `src/shared/container.ts`, `src/shared/keys.ts`, `src/shared/manifest.ts`, `e2e/container.spec.ts`.
- [ ] Change: the encrypted file format from the design document, with a streaming encrypt and a streaming decrypt that run unchanged in Node, the Worker, and browsers.
  HKDF key derivation from a master key of 64 lowercase hex characters.
  One schema that parses `piece.json`, `asset.json`, and `museum.json` into branded types.
- [ ] Reference: `.scratch/spike-crypto/` and `.scratch/arena/candidate-2/proof/shared/` hold working throwaway versions and their tamper cases.
- [ ] Result you see: a test report that lists every round trip and every rejected tamper case.
- [ ] Unit: a round trip returns the input, including an empty file of 60 bytes and a file of exactly 1 MiB.
  Each of these is rejected: a flipped bit in the header, in the first ciphertext byte, in a middle byte, and in the last tag byte, a header with no chunk, a file cut mid-chunk, a file cut on a chunk boundary, the same cut with the header length patched, two swapped chunks, trailing bytes, a `plainBytes` that differs from the expected value, and a blob over `maxBlobBytes`.
  A master key in any other format is rejected.
  The HKDF output matches the RFC 5869 test vector.
- [ ] Live: Chromium, WebKit, and Firefox each stream-decrypt a 16 MiB file from a local server.
  Pass: the SHA-256 of the output equals the SHA-256 of the plaintext in all three.
- [ ] Perf: longest main-thread task while stream-decrypting 63 MiB in Chromium at a paced 100 Mbit/s.
  Probe: `PerformanceObserver` for `longtask`.
  Baseline: the prototype saw no task of 50 ms or more.
  Fails at 50 ms.

### Step 2: `feat(cli): add museum stage and generated fixtures`

- [ ] Files: `cli/museum.ts`, `cli/stage.ts`, `cli/store.ts`, `fixtures/generate.ts`, `fixtures/key.ts`, `vite/content.ts`, `vite.config.ts`, `.gitignore`.
- [ ] Change: `pnpm museum stage <slug> <file.glb> --poster <image>` encrypts a model without optimising it (`pipeline: 0`), stores the blob in the simulated bucket, and writes `asset.json` and `poster.webp`.
  `pnpm fixtures` builds ten synthetic models and posters in code, covering both kinds, lights, oversize content, and textures, and stages them with the public fixture key into a git-ignored fixture folder.
  `pnpm fixtures --at-limits` makes each fixture as heavy as the limits for its kind allow.
  `vite/content.ts` assembles and validates the manifest from `CONTENT_DIR`.
- [ ] Result you see: `pnpm fixtures` fills the simulated bucket and prints ten slugs.
- [ ] Unit: two runs on one source write two different blobs, and both decrypt to the same plaintext.
  Two pieces in one slot fail the build.
  A malformed `piece.json` fails with the file and the field named.
  The master key is read from the environment and never from the command line.
- [ ] Live: a Node script reads each staged blob from the simulated bucket and decrypts it.
  Pass: all ten plaintext hashes equal the fixture hashes.
- [ ] Perf: staging time for a 63 MiB source.
  Probe: `time`.
  Baseline: this step sets it.
  Fails over 10 s.

### Step 3: `feat(worker): add blob and key routes`

- [ ] Files: `src/worker/index.ts`, `cloudflare.config.ts`, `vitest.config.ts`.
- [ ] Change: the two routes in the design document's Worker contract.
  The bundled manifest is the list of published hashes.
  The blob route returns the R2 stream untouched.
  The key route derives the file key from the master secret and the manifest's salt.
- [ ] Result you see: `curl` gets ciphertext from the blob route, and a key only with same-origin headers.
- [ ] Unit, in `@cloudflare/vitest-plugin` against a simulated bucket: every row of the contract.
  The blob response is `application/octet-stream` and immutable.
  The key response is 32 bytes and `no-store`, and equals HKDF of the fixture master and the manifest salt.
  A foreign `Origin` gets 403.
  A `Sec-Fetch-Site` other than `same-origin` gets 403.
  An unlisted hash gets a JSON 404 on both routes.
  Any other `/api` path gets a JSON 404.
  A missing or malformed `MASTER_KEY_V<n>` gets a JSON 500 that names the version.
- [ ] Live: against the local preview, `GET /api/blob/<sha>` starts with the bytes `G3DE`.
  A same-origin page fetch of `POST /api/key/<sha>` returns 32 bytes.
  A cross-origin fetch gets 403.
- [ ] Perf: buffered reads of a blob body inside the Worker.
  Probe: a spy on `arrayBuffer` and `text` in the unit test.
  Baseline: 0.
  Fails at 1.
  Also record the mean key-route time over 1,000 calls in a Vitest bench.

### Step 4: `feat(web): add tracer that renders one encrypted piece`

- [ ] Files: `src/exhibits/load-piece.ts`, `src/app/main.ts`, `src/engine/hook.ts`, `vite.config.ts`, `e2e/setup.ts`, `e2e/tracer.spec.ts`, `e2e/protection.spec.ts`, `.github/workflows/ci.yml`.
- [ ] Change: the page requests one fixture's blob and key together, checks the status, the content type, and the magic bytes, decrypts the stream with a non-extractable key, parses the result with `GLTFLoader.parseAsync`, and draws it with plain three.js.
  When the manifest holds no piece, the page requests nothing and stays the titled page.
  `pnpm dev` runs the fixture world and needs no secrets file.
  The e2e build mode adds the `window.__museum` test hook.
  A separate CI job audits the production build.
- [ ] Result you see: `/` shows a lit fixture model that travelled encrypted from the simulated bucket through the Worker.
- [ ] Unit: each bad response maps to the right `FailWhy`.
  An HTML body is `busy`, a 404 is `stale`, bad magic is `corrupt`, and a failed tag is `corrupt`.
  A manifest with no piece starts no request and reports no error.
- [ ] Live: Chromium, WebKit, and Firefox draw the model, and it covers more than 10% of the canvas.
  On a clean clone with no secrets file, `pnpm fixtures` and then `pnpm dev` draw the model.
  In the production build, no response body starts with `glTF`, a `__THREE_DEVTOOLS__` listener installed before the page scripts receives zero events of any type, `window.__museum` is undefined, and the output holds no `.map` file.
- [ ] Perf: longest main-thread task between the first blob byte and the decrypted buffer.
  Probe: the test hook.
  Baseline: none before this step.
  Fails at 50 ms.
  Also record the longest task during parse and first render, as the baseline for PR5 step 3.

### Step 5: `feat(pipeline): add optimised display copies`

- [ ] Files: `cli/lint.ts`, `cli/optimise.ts`, `cli/stage.ts`, `src/exhibits/load-piece.ts`, `public/_headers`, `public/basis/**`, `src/shared/limits.ts`, `fixtures/generate.ts`, `docs/export-from-blender.md`, `.github/actions/setup/action.yml`.
- [ ] Change: `museum stage` gains the lint, optimise, and measure steps of the flow in the design document (`pipeline: 1`).
  The browser gains the Meshopt decoder and `KTX2Loader` with a self-hosted transcoder.
  `load-piece.ts` rejects with `timeout` when preparing takes longer than `LIMITS.load.prepareMs`.
  `public/_headers` sets the content security policy, with a comment that explains why `'unsafe-eval'` is present.
  The shared CI setup action installs the `ktx` binary, and the CLI fails with an install hint when `ktx` is missing or older than 4.4.0.
- [ ] Owner action: decision 7.
- [ ] Reference: `.scratch/research/assets.md` has the glTF Transform calls.
  `.scratch/research/verification.md` corrects three of its claims.
- [ ] Result you see: staging prints sizes before and after, and the textured fixture loads from a much smaller file.
- [ ] Unit: no names, custom properties, cameras, or animations remain in the output.
  The copyright string is present.
  Lights are kept.
  A breached limit exits non-zero and names the limit.
  A transmission material fails lint.
  A sun over 50 or a point or spot light over 100 fails lint, and the message names the Lighting Mode setting.
  Normal-map textures use RDO lambda 0.25, and colour textures use 0.5.
- [ ] Live: under the production content security policy, the KTX2 and Meshopt fixture draws in Chromium, WebKit, and Firefox.
  With `'unsafe-eval'` removed from the header, `loadPiece` rejects with `timeout`.
- [ ] Perf: `gpuBytes` and blob bytes of the optimised fixtures.
  Probe: `museum measure` on the pipeline output.
  Baseline: the unoptimised numbers from step 2.
  Fails over `LIMITS.piece` for the fixture's kind.

## PR3 chore(deploy): add Previews, production, publish, and verify

- [ ] Depends on: PR2.
- [ ] Result when merged: each pull request gets a Preview behind sign-in that works on a phone, and each merge to `main` deploys to locked production.

### Step 1: `chore(deploy): add locked Previews of the fixture museum`

- [ ] Files: `.github/workflows/deploy.yml`, `cloudflare.config.ts`, `cli/store.ts`, `scripts/cloud-setup.sh`, `scripts/preview-deploy.ts`, `docs/runbook.md`.
- [ ] Change: every push to a pull request branch in the owner's repo deploys a Preview, which is a production-mode build of the fixture museum.
  The job runs `pnpm fixtures`, uploads the blobs to the private bucket `museum-fixtures`, and runs `cf previews deploy`.
  For a Preview, `cloudflare.config.ts` binds `PIECES` to `museum-fixtures`, and the Preview's secret `MASTER_KEY_V1` holds the public fixture key.
  Cloudflare Access requires sign-in for all traffic to the Worker.
  `workersDev` and `previewUrls` are set explicitly.
  After each deploy, the job requests the Preview without credentials and fails unless the answer is the redirect to the Access sign-in page.
  `scripts/preview-deploy.ts` holds the fixture, upload, and deploy steps, so the Mac can run them too.
  With `--at-limits`, run from the Mac, it deploys the heaviest museum that the limits allow, under the Preview name `at-limits`.
  A lifecycle rule deletes objects in `museum-fixtures` after 30 days.
  The runbook notes that a Preview older than 30 days shows failed bays until its branch is pushed again.
- [ ] Owner action: decision 5, then run `scripts/cloud-setup.sh previews`.
- [ ] Result you see: after sign-in, a Preview URL shows the tracer on a phone.
- [ ] Unit: the store builds the expected `cf` arguments and uploads nothing when the object already exists.
  Only deploy steps receive the Cloudflare token.
  A pull request from a fork runs no deploy step.
- [ ] Live: on a Preview URL, after sign-in, the tracer renders the fixture on a real iPhone in Safari and on a real Android phone in Chrome.
  A request without credentials to the Preview's `/` and to its `/api/blob/<sha>` gets the Access sign-in redirect.
  After sign-in, the Preview's `/nope` returns status 404.
- [ ] Perf: Worker CPU time for one request of the largest at-limits blob, 16 MiB.
  Probe: Workers Logs for the `at-limits` Preview.
  Baseline: none before this step.
  Fails at 5 ms, half of the free plan's 10 ms limit.
  Also record the transfer size of a second visit to that blob and the download throughput.
  A second visit that downloads the blob again opens a follow-up PR for Workers Cache.

### Step 2: `chore(deploy): add locked production, museum publish, and verify`

- [ ] Files: `.github/workflows/deploy.yml`, `cloudflare.config.ts`, `cli/museum.ts`, `cli/publish.ts`, `cli/store.ts`, `cli/verify.ts`, `scripts/cloud-setup.sh`, `content/museum.json`, `docs/runbook.md`.
- [ ] Change: the private bucket `museum-pieces`, the production secret `MASTER_KEY_V1`, and a production deploy on every merge to `main`, built from `content/`.
  Access still covers all traffic, so production is locked.
  While the site is locked, a production deploy whose manifest holds a piece first requests the production URL without credentials, and stops unless the answer is the redirect to the Access sign-in page.
  A manual trigger on the workflow deploys a chosen branch to production while it is locked.
  `museum publish <slug>` checks that the staged blob decrypts under the current key, uploads it unless an object of that name exists, and reads it back.
  It refuses the fixture key.
  `pnpm museum` loads `.dev.vars.content` into the environment, so the key is never typed.
  `museum verify` checks every manifest blob and its plaintext hash in the bucket and lists objects that no manifest names.
  With `--site <url>` it also fetches each blob and key through the site.
  The deploy job refuses to deploy when a manifest hash is missing from the bucket.
  The runbook covers first setup, publishing a piece, key rotation, removing a piece, deleting orphaned objects, and keeping source files.
- [ ] Owner action: decisions 11 and 12.
- [ ] Result you see: after sign-in, the production URL shows the site as it is on `main`, with no piece.
- [ ] Unit: `verify` reports a missing blob and a hash mismatch.
  The deploy gate fails on a missing blob, tested against the simulated bucket.
  Publish to the real bucket refuses the fixture key.
  A blob staged under another key is refused before any upload.
  A locked production deploy that holds a piece stops when the request without credentials gets anything but the Access redirect.
  `scripts/cloud-setup.sh` never prints the key and never replaces an existing key file.
- [ ] Live: staging and publishing a fixture model under the real key, from a temporary content folder, puts one object in `museum-pieces` and reads it back with a matching hash.
  `museum verify` then passes for that folder.
  After the object is deleted, `museum verify` and the deploy gate both fail.
  A request without credentials to the production URL gets the Access sign-in redirect.
- [ ] Perf: time to upload and read back one 16 MiB blob.
  Probe: `time` on the publish command.
  Baseline: none before this step.
  Fails over 60 s.

## PR4 feat(museum): add a walkable building for desktop and phones

- [ ] Depends on: PR3.
- [ ] Result when merged: you walk the building on a desktop with a locked mouse and on a phone by taps, with a grey box in every bay.

### Step 1: `feat(plan): add floor plan, collision, and walk step`

- [ ] Files: `src/plan/types.ts`, `src/plan/museum-plan.ts`, `src/plan/validate.ts`, `src/plan/collide.ts`, `src/plan/svg.ts`, `docs/floor-plan.svg`.
- [ ] Change: the ring floor plan as data, with an outer edge of 36 m by 18 m, a 4 m corridor, and ten slots in bays on the outside.
  A validator.
  A walk step that moves a circle against wall segments and slot footprints in substeps of at most half the visitor's radius, and slides along walls.
  `pnpm plan:svg` draws the plan.
- [ ] Reference: `.scratch/research/nav-evidence/collide.mjs` and `plans.mjs`.
- [ ] Owner review of the drawing: do the ring, the bays, and the case size look right?
- [ ] Result you see: `docs/floor-plan.svg` shows the ring, ten numbered slots, and the spawn point.
- [ ] Unit: 2,000,000 seeded random steps, including 250 ms frame hitches, never cross a wall and never enter a slot footprint.
  A diagonal push slides.
  The spawn pose and every view pose are on free floor and have line of sight to their slot.
  Slot orders are 1 to 10 with no repeat.
  At most 4 slots are in line of sight from any floor point.
- [ ] Live: CI regenerates the SVG and fails when the committed file differs.
- [ ] Perf: cost of one walk step.
  Probe: Vitest bench.
  Baseline: the research prototype measured about 5 microseconds.
  Fails over 50 microseconds.

### Step 2: `feat(engine): add frame loop, device tier, and generated building`

- [ ] Files: `src/engine/engine.ts`, `src/engine/frame.ts`, `src/engine/loop.ts`, `src/engine/tier.ts`, `src/engine/hook.ts`, `src/shell/shell.ts`, `src/shell/generated.ts`, `src/exhibits/placeholder.ts`, `src/app/main.ts`, `src/app/store.ts`, `e2e/shell.spec.ts`, `e2e/baselines/**`.
- [ ] Change: the renderer, a loop that draws only when something asks for a frame, the device tier decided once at boot, and a building generated from the floor plan behind the `ShellFactory` type.
  The engine owns the light, which is unbaked: a code-made environment map and ambient light.
  Tone mapping is Khronos PBR Neutral.
  The frame follows the order in the design document.
  The tracer's model moves to a temporary spot in the entrance hall.
  Every bay shows a plain grey box, drawn from code, that is 1 m tall and covers its slot's solid footprint.
- [ ] Owner review of the look: is the unbaked building acceptable until the Blender building replaces it?
  Do the grey boxes work as placeholders?
- [ ] Result you see: the entrance hall from the spawn pose.
- [ ] Unit: the loop stops when nothing requests a frame.
  The tier table maps pointer type and screen size to `compact` or `full`.
  Each box covers exactly the footprint of its slot.
- [ ] Live: the spawn-pose screenshot matches its baseline within 0.1% of pixels in the pinned container.
  Two seconds of idle time draw zero frames.
- [ ] Perf: draw calls of the building with its ten boxes.
  Probe: `renderer.info` through the test hook, read after a frame.
  Baseline: none before this step.
  Fails over 40.

### Step 3: `feat(walk): add keyboard walking and drag-look`

- [ ] Files: `src/engine/input.ts`, `src/engine/walk.ts`, `src/engine/frame.ts`, `src/shared/limits.ts`, `e2e/walk.spec.ts`.
- [ ] Change: W, A, S, D and the up and down arrows walk at 2.5 m/s with Shift for a faster pace.
  The left and right arrows turn the view at 90 degrees per second.
  A mouse drag turns the view with a visible cursor.
  This is how a visitor looks around whenever the mouse is not locked.
  The view takes focus when it appears, and a key press acts only while it or a button on it has focus.
  A key release always counts.
  There is no head bob.
- [ ] Owner review: walk the ring on a desktop.
  Judge speed, turning, and field of view.
- [ ] Result you see: you walk the whole ring and return to the entrance.
- [ ] Unit: a window blur or a tab switch releases held keys.
  A short press is a click and a moved press is a drag.
  Pitch is clamped.
  The left and right arrows change the heading and not the position.
- [ ] Live: with the real W key held toward a wall, the visitor stops one radius from it.
  Held diagonally, the visitor slides along it.
  A scripted lap by the four arrow keys alone passes all ten bays in order and then ends within 1 m of the spawn point.
- [ ] Perf: frames drawn between 1 s and 3 s after the last input.
  Probe: the test hook's frame counter.
  Baseline: 0 from step 2's idle test.
  Fails above 0.

### Step 4: `feat(walk): add locked mouse look, a menu, and hold C to free it`

- [ ] Files: `src/app/machine.ts`, `src/app/lock.ts`, `src/app/main.ts`, `src/app/store.ts`, `src/engine/input.ts`, `src/engine/walk.ts`, `src/engine/frame.ts`, `src/engine/hook.ts`, `src/ui/menu.ts`, `src/ui/hud.ts`, `src/ui/style.css`, `src/shared/limits.ts`, `e2e/fake-lock.js`, `e2e/look.spec.ts`.
- [ ] Change: a mouse click on the view that is not a drag asks the browser to lock the mouse.
  While the mouse is locked, the cursor is hidden and mouse movement turns the view by `LIMITS.visitor.look`, 0.002 radians per pixel.
  The page never asks before that first click, and a tap never asks.
  While C is held, the mouse is free and the pose stands still.
  C does nothing before the first lock, and afterwards it counts even while the browser is still granting a new lock.
  When the browser ends the lock, through Esc, a tab switch, or a lost window, the menu opens.
  The menu is a page panel with a Resume button and the list of controls, and nothing moves while it is open.
  The M key opens and closes it, and Esc opens it and never closes it.
  The menu takes focus when it opens, and a key press also acts while the menu has focus.
  Releasing C or closing the menu asks for the lock again, but only for a visitor who has had it.
  A release of C counts wherever the focus is.
  The view then takes focus again if the visitor is walking, and an open menu keeps its focus.
  A click on a page button gives focus back to the view, unless it opens the menu or inspect, because Safari on a Mac drops the focus on such a click.
  When the browser refuses within 1,250 ms of a lock that the browser ended, the page asks once more 1,300 ms after that loss.
  It asks only if the page still wants the lock at that moment.
  Chrome refuses every request for 1,250 ms after an Esc that ended a lock.
  When the browser refuses otherwise, or refuses that second request, the view stays usable and shows "Click to look around", and the next click asks again.
  Nothing else retries by timer.
  Until the first lock, one line at the bottom reads "Click or drag to look around, and press Esc to get your mouse back".
  On a device with no mouse, or in a browser with no mouse lock, it reads "Drag to look around".
  A refusal before the first lock leaves that line as it is, and "Click to look around" shows only to a visitor who has had the lock.
  The view cancels the wheel, and it cancels the context menu while the mouse is locked.
  `src/app/machine.ts` starts here with the modes `walking` and `menu`.
  `src/app/lock.ts` is the only code that calls the lock API.
  It asks inside the visitor's own click or key handler, with two exceptions.
  One is the retry by timer.
  The other is a release of C that comes before the browser has freed the mouse, where the request waits for the browser's report that the mouse is free.
- [ ] Reference: `.scratch/controls/merged-probe/` holds a working reducer, lock module, and browser checks from before the last review.
  They lack the retry by timer, `cDown`, and the focus rules, and their check of Resume inside the wait still expects "Click to look around".
  `.scratch/recheck4/retry/probe/` is the same code with the retry, and `.scratch/recheck4/retry/cases.mjs` checks the retry.
  Do not copy the `?retry=` switch in that lock module, because it selects wrong versions for the tests.
  `.scratch/spike-pointerlock/scripts/fake-lock.js` is the fake lock, and `.scratch/recheck3/tests/verify/strict-fake.js` adds the rule that a held lock keeps the cursor position fixed.
  The "Traps" section of `.scratch/spike-pointerlock/REPORT.md` lists how such a test can pass by mistake.
- [ ] Before relying on the fake lock alone: write one real-lock check for headless Firefox in `e2e/look.spec.ts`, after the pattern of `.scratch/recheck3/tests/real-ff.mjs`, and run it 20 times in the pinned container.
  In each run a click locks the mouse, a 200 px move turns the view by 0.4 radians, C frees the mouse, a short hold locks it again on release, and a 5.5 s hold ends in "Click to look around" and one click.
  The check reads state from console messages only, because a state read through Playwright counts as a user gesture.
  Record the number of passing runs in `docs/measurements.md`.
  If all 20 runs pass, the check stays in the suite.
  If not, remove it, and the fake lock stays the only automated check.
- [ ] Owner review: walk the ring with the mouse locked.
  Judge look speed, and whether the line at the bottom is a clear enough start.
- [ ] Result you see: you click once and look around the museum as in a game.
- [ ] Unit: every `appReduce` transition between `walking`, `walking` with C held, and `menu`, including pairs that return the same state.
  Only `walking` without C held wants the lock, and only it moves the pose.
  Resume with C still down leads to `walking` with C held.
  A movement of 200 px turns the view by 0.4 radians.
  A window blur or a tab switch counts as releasing C.
  A release of C counts wherever the focus is.
  C is ignored on repeat, and while Control, Meta, or Alt is down.
- [ ] Live, with the fake lock that Playwright injects, in Chromium, WebKit, and Firefox: before any click, W walks, a drag turns the view, and the page has asked for no lock.
  While it is held, the fake lock keeps the cursor position fixed and sends every mouse event to the view, as a real lock does.
  A click on the view locks the mouse, and a 200 px move then turns the view by 0.4 radians.
  With C held, a mouse move and the W key change nothing, and releasing C locks the mouse again.
  Five taps of C, sent as key events in one task, end with the mouse locked and the menu closed.
  C released and pressed again in one task, as in `retap.mjs` of the merged probe, and then held, leaves the mouse free until C is released.
  The fake lock's stand-in for Esc opens the menu.
  Resume 200 ms later closes the menu and shows no line, and the mouse is locked by 1,400 ms after that stand-in with no further click.
  With a fake lock that also refuses the second request, the view shows "Click to look around", the mouse stays free for two more seconds, and one click then locks it.
  After Resume at 200 ms and M at 600 ms after the stand-in, the menu is open and the page asks for no lock in the next two seconds.
  After Resume at 200 ms and C pressed at 500 ms and held to 2,000 ms, the page asks for no lock while C is down, and releasing C locks the mouse.
  A refused first click opens no menu and leaves the first line as it is, the page asks for no lock in the next two seconds, and a drag still turns the view.
  A wheel turn over the view is cancelled, so its event reports `defaultPrevented` as true, with the mouse locked and with it free.
  With emulated touch, a tap asks for no lock.
  On an emulated phone in Chromium, the line at the bottom reads "Drag to look around".
- [ ] Live, owner action, decision 25: on the Preview, in Chrome, Safari, and Firefox windows, the owner tries the real lock and writes each result in `docs/measurements.md`.
  A click on the view hides the cursor, and the mouse turns the view.
  One press of Esc opens the menu, and the menu stays open.
  Resume two seconds after Esc brings mouse look back at once.
  Resume right after Esc brings it back within two seconds with no further click, or shows "Click to look around", and one click then brings it back.
  Releasing C brings mouse look back after a quick tap, after about one second, and after a slow count to six.
  A right click while locked opens nothing.
  After a switch to another app and back, the menu is open and nothing walks.
  Pass: no check needs more than one extra click, and the cursor is never hidden while the view ignores the mouse.
  Also record which checks needed the extra click, whether the same hand movement turns the view by a similar angle in all three browsers and at 100 and 150 percent zoom, and whether a trackpad can look while W is held.
  In Safari, also record whether the browser shows its own message when the lock starts, and whether the message returns after every release of C.
- [ ] Perf: frames drawn in 2 s while the mouse is locked and still, in 2 s of mouse movement with C held, and in 2 s with the menu open.
  Probe: the test hook's frame counter, with the fake lock.
  Baseline: 0 from step 2's idle test.
  Fails above 0.

### Step 5: `feat(walk): add tap-to-go and touch look`

- [ ] Files: `src/engine/input.ts`, `src/engine/travel.ts`, `src/engine/tier.ts`, `src/engine/frame.ts`, `e2e/touch.spec.ts`.
- [ ] Change: a tap on the floor walks there, and a tap on a slot walks to its view pose.
  A mouse click does the same only where the browser has no mouse lock, because elsewhere it locks the mouse.
  A one-finger drag turns the view.
  A key press or a press on the view cancels a walk in progress, and mouse movement does not.
  A walk that stalls against a wall stops.
  A portrait screen gets a wider vertical field of view.
  Hit testing is maths on the floor plan, with no mesh raycast.
- [ ] Owner review: walk a lap on a phone through the Preview URL, using taps and drags only.
- [ ] Result you see: the museum on a phone, walked with one thumb.
- [ ] Unit: a tap behind a wall stops at the wall.
  A tap is told apart from a drag by distance and time.
  A stalled walk ends after 0.5 s without progress.
  A mouse click on the floor starts a walk only when the browser has no mouse lock.
- [ ] Live: with emulated touch, a floor tap arrives within 0.3 m of the tapped point, and a tap on a slot ends facing it within 5 degrees.
  On a real phone, the owner completes a lap.
- [ ] Perf: time from a tap to the first frame that moves.
  Probe: the test hook.
  Baseline: none before this step.
  Fails over 100 ms.

## PR5 feat(exhibits): add bays, mounted pieces, and streaming

- [ ] Depends on: PR4.
- [ ] Result when merged: ten fixture pieces sit in their bays, load ahead of you, and unload behind you.

### Step 1: `feat(exhibits): add bays with furniture, plaques, and posters`

- [ ] Files: `src/exhibits/host.ts`, `src/exhibits/kinds.ts`, `src/exhibits/furniture.ts`, `src/exhibits/placeholder.ts`, `src/engine/engine.ts`, `src/engine/frame.ts`, `vite/content.ts`, `src/plan/museum-plan.ts`, `docs/floor-plan.svg`, `e2e/bays.spec.ts`, `e2e/baselines/**`.
- [ ] Change: each slot that has a piece gets furniture from the `KINDS` table, a plinth or a case with an opaque back, plus a plaque with the bay number and title, and the piece's poster drawn in the poster pass.
  A slot with no piece keeps its grey box, with no plaque and no poster.
  `vite/content.ts` now checks each piece's slot against the floor plan.
  The plan files change only if the owner picks another case size.
  The tracer's model stays until step 2.
- [ ] Owner review of the look: walk past a plinth and a 3 m case.
  Judge the sizes.
- [ ] Result you see: every bay shows a plinth or a case with its poster.
- [ ] Unit: the furniture footprint lies inside its slot footprint for both kinds.
  A piece whose slot does not exist fails the build with the slug named.
  A manifest with three pieces gives three sets of furniture and seven boxes.
- [ ] Live: screenshots of three bays match their baselines.
  With the generated building replaced by a stub that returns an empty object, every bay still reports its furniture bounds, its plaque text, and its poster through the test hook.
  The stub run compares no screenshot.
  With an empty content folder, all ten bays show a box and the page sends no `/api` request.
- [ ] Perf: draw calls at the pose with the most bays in view.
  Probe: the test hook.
  Baseline: the count from PR4 step 2.
  Fails over 100.

### Step 2: `feat(exhibits): mount pieces in their own scenes`

- [ ] Files: `src/exhibits/host.ts`, `src/exhibits/load-machine.ts`, `src/exhibits/fit.ts`, `src/exhibits/rig.ts`, `src/exhibits/dispose.ts`, `src/engine/frame.ts`, `src/app/main.ts`, `e2e/tracer.spec.ts`, `e2e/protection.spec.ts`, `e2e/pieces.spec.ts`.
- [ ] Change: each exhibit gets its own `THREE.Scene`, drawn after the museum with the same camera and depth buffer.
  A piece is fitted to 98% of its slot, turned by `fit.turnY`, and scaled by `fit.scale`.
  Point and spot light intensity is multiplied by the scale squared and by `fit.lightGain`, and light distance by the scale.
  A `studio` piece gets the engine's environment map and one key light.
  An `own` piece gets nothing added.
  A diorama is clipped at its case interior.
  The poster fades out over 300 ms once the piece is ready.
  Disposal releases every geometry, material, texture, and image bitmap.
  The loaded scene is used directly and never cloned.
  Mounted pieces replace the temporary tracer model, and the tracer and protection tests now watch a mounted piece.
  `pnpm dev:content` runs Vite in `content` mode, which shows the local museum from `content/` with the key in `.dev.vars.content`.
- [ ] Reference: `.scratch/spike-diorama/REPORT.md` lists the traps: cloning breaks light targets, and exact-fit content is cut by the clip planes.
- [ ] Owner review of the look: compare a fixture diorama in its case with the prototype's screenshots.
- [ ] Result you see: walking to a bay swaps the poster for the model.
- [ ] Unit: every `loadReduce` transition, including illegal pairs that return the same state.
  The fit scale, the bottom-centre placement, and the margin.
  Light scaling: point and spot lights change, and directional lights do not.
  Clip planes equal the case interior.
- [ ] Live: switching a diorama's lights off changes 0 museum pixels outside the case.
  The oversize fixture changes 0 pixels outside the case.
  A poster outside a diorama's case stays visible while that diorama is drawn.
  A diorama at half scale matches its full-scale reference within 2% of case pixels.
  At 150 ms into the fade, both the poster and the piece are visible, and two consecutive frames show no depth flicker.
  `pnpm dev:content` on a temporary content folder shows its piece, and a changed `fit.turnY` turns the piece after a reload.
  The check uses the key in `.dev.vars.content`, or creates that file with a throwaway key when it does not exist.
  It never overwrites an existing key file.
  With that key file present, `pnpm dev` and the e2e preview still decrypt the fixtures.
- [ ] Perf: GPU objects left after 20 load and unload cycles.
  Probe: `renderer.info.memory` through the test hook.
  Baseline: the count before the first load.
  Fails at 1 above the baseline.

### Step 3: `feat(exhibits): add streaming rule, byte budget, and failure states`

- [ ] Files: `src/exhibits/streaming.ts`, `src/exhibits/host.ts`, `src/exhibits/load-machine.ts`, `src/engine/input.ts`, `src/ui/hud.ts`, `src/ui/menu.ts`, `src/ui/style.css`, `src/app/store.ts`, `src/engine/perf-lap.ts`, `src/shared/limits.ts`, `scripts/perf-local.ts`, `e2e/streaming.spec.ts`.
- [ ] Change: the `wanted` function from the design document decides which pieces are loaded, with at most two fetches and one preparing piece at a time, started in the order of the wanted list.
  A bay shows download progress, and a failed bay shows its reason and a Retry button.
  The R key does the same for the current slot, and the button names it, except on touch.
  The menu's list of controls gains R.
  `?perf=1` works in every build: it loads a scripted lap on demand and shows frame times, long tasks, peak resident bytes, the build's commit, and the number of pieces that reached `ready`.
  `pnpm perf:local` runs that lap in headless Chromium on the Mac's GPU against the at-limits fixtures.
- [ ] Result you see: pieces arrive ahead of you and leave behind you.
  A blocked piece offers Retry.
- [ ] Unit: the wanted list for every slot under both tier budgets.
  The current slot is always included.
  A slot with no piece is never in the list, also when it is the nearest.
  A deep-link target comes first.
  The current slot changes only when another is nearer by 1.5 m.
  The first load started is the first slot of the wanted list.
  An `unwant` aborts the fetch.
  A result that arrives after an `unwant` is disposed and never shown.
- [ ] Live: with one blob blocked, only that bay shows Retry, and the other nine load.
  Unblocking and pressing Retry brings the piece to `ready`.
  With the mouse locked by the fake lock, the R key does the same, and so does holding C and clicking Retry.
  The view then has focus, and releasing C locks the mouse again.
  After a full scripted lap, the loaded set equals the wanted list.
- [ ] Live, owner action: on each reference phone, with Low Power Mode off, a ten-minute walk past all ten bays of an at-limits Preview finishes with no page reload and no lost context, and pieces unload on the way.
  This needs no real model, and it tests the limits on real phones before any real piece is published.
  If it fails, lower the budgets in `src/shared/limits.ts` in this step and walk again.
- [ ] Perf: peak resident `gpuBytes` over a scripted lap with the at-limits fixtures.
  Probe: the test hook.
  Baseline: none before this step.
  Fails over the tier budget.
  Also the longest task over that lap.
  Probe: `pnpm perf:local`.
  Baseline: the parse and first-render task recorded in PR2 step 4.
  Fails over 100 ms.
  Also record the 95th percentile frame time of the `?perf=1` lap on the at-limits Preview, on each phone, as the baseline for PR6.

### Step 4: `chore(content): publish the ten placeholder cubes`

- [ ] Files: `content/pieces/**`, `content/museum.json`.
- [ ] Change: the ten cubes from PR1 step 2 become the museum's own pieces, `cube-01` to `cube-10`, each an `object` in the bay of its number.
  Each is staged and published with `museum stage` and `museum publish` under the key in `.dev.vars.content`, and its `piece.json`, `asset.json`, and `poster.webp` are committed.
  No model file is committed.
  Tests, `pnpm dev`, and Previews keep the generated fixtures.
- [ ] Result you see: `pnpm dev:content` and locked production show cubes 1 to 10 in their bays.
- [ ] Unit: the manifest built from `content/` validates against the plan with ten pieces in ten different slots.
- [ ] Live: `museum verify` passes for `content/`.
  In `pnpm dev:content`, all ten cubes reach `ready` on a scripted lap.
- [ ] Perf: summed `gpuBytes` of the ten cubes.
  Probe: `museum measure` on the pipeline output.
  Baseline: none before this step.
  Fails over the `compact` tier budget.

## PR6 chore(gate): test two real pieces on real phones and lock limits

- [ ] Depends on: PR5, and owner decisions 1 to 4 and 13 to 17.
- [ ] Files: `content/pieces/**`, `src/shared/limits.ts`.
- [ ] Change: the owner publishes the first finished object and the first finished diorama.
  Each replaces the placeholder cube in its bay.
  This PR waits for those two models, and only PR9 waits for this PR.
  The manual trigger deploys this branch to locked production, and both phones visit it there.
  No PR merges to `main` between that deploy and the end of the phone session, because a merge replaces the build on production.
  `LIMITS` changes from guesses to numbers that this gate and the phone walk of PR5 step 3 measured.
- [ ] Owner action: run `museum measure` on both exports and commit the two rows to `docs/measurements.md`.
  No model file is committed.
  Then stage and publish the two pieces, compare each with its Blender render by eye in `pnpm dev:content`, and run the phone session.
- [ ] Result you see: real art on real phones, and a limits file whose numbers have a measurement behind them.
- [ ] Unit: the manifest with the two real pieces validates.
  A piece at a size that this gate measured as failing is rejected by `museum stage`.
- [ ] Live: on each phone, with Low Power Mode off, ten minutes of walking between the two real bays on locked production finish with no page reload and no lost context.
  On desktop, each real piece matches its Blender render to the owner's eye.
- [ ] Perf: 95th percentile frame time on the `?perf=1` lap, on each phone, on locked production.
  Probe: the lap's on-screen report, which must show this branch's commit and two pieces `ready`.
  Baseline: the same lap on the at-limits Preview, recorded in PR5 step 3.
  Fails over 40 ms.
  A steady 30 frames per second is 33.3 ms, so the gate has a margin.
- [ ] If the perf box fails: stop.
  Add a PR for a smaller texture tier on `compact` devices before PR9.

## PR7 feat(nav): add static pages, deep links, and the index

- [ ] Depends on: PR5.
- [ ] Result when merged: every piece has its own page and link, and any piece is two actions away.

### Step 1: `feat(pages): add prerendered pages and plain mode`

- [ ] Files: `vite/prerender.ts`, `vite.config.ts`, `src/ui/templates.ts`, `src/ui/style.css`, `index.html`, `public/404.html`, `src/app/main.ts`, `src/app/machine.ts`, `scripts/size.ts`, `e2e/pages.spec.ts`.
- [ ] Change: the build writes `/`, one page per piece at `/piece/<slug>`, and the 404 page, from the manifest.
  Each page has the title, the text, the alt text, the poster, and Open Graph tags in its first HTML, and names the artist, the copyright line, and the contact.
  Links that must be absolute start with `museum.origin`.
  Without JavaScript, WebGL2, or `crypto.subtle`, the static page stays and says why.
  The app starts in `booting` and moves to `plain` or `walking`.
- [ ] Reference: `.scratch/arena/candidate-2/proof/` shows `404-page` handling and a piece page that resolves without a redirect.
- [ ] Result you see: the first HTML of `/piece/<slug>` carries the piece's own share image, and every page reads without scripts.
- [ ] Unit: each page has a title, a description, alt text, the artist, the copyright line, the contact, and an `og:image` and a canonical link that start with `museum.origin`.
  The templates escape HTML in owner text.
  An empty manifest builds a valid `/` with no list of pieces.
- [ ] Live: with JavaScript off, all ten pieces are readable with images.
  `/piece/nope` returns status 404 and lists the pieces.
  With WebGL off, the page stays static and shows a notice.
- [ ] Perf: Largest Contentful Paint on `/` with Chromium throttled to 4G.
  Probe: Playwright with `PerformanceObserver`.
  Baseline: `/` before this step.
  Fails over 2.5 s.
  Also HTML bytes per page.
  Probe: `scripts/size.ts`.
  Baseline: this step sets it.
  Fails over 30,000.

### Step 2: `feat(nav): add app modes, routes, deep links, and jumps`

- [ ] Files: `src/app/machine.ts`, `src/app/router.ts`, `src/app/main.ts`, `src/engine/travel.ts`, `src/engine/input.ts`, `src/engine/frame.ts`, `src/ui/hud.ts`, `src/ui/menu.ts`, `e2e/nav.spec.ts`.
- [ ] Change: `appReduce` gains the mode `travelling`, and the router joins it.
  `/piece/<slug>` starts at that slot's view pose.
  Next and Previous buttons, and the N and P keys, travel between pieces by a glide when the target is in sight and by a fade when it is not.
  The button labels name their keys, except on touch, because a locked mouse cannot click them.
  The menu's list of controls gains N and P.
  They skip a bay with no piece, and they are hidden when there is no other piece to go to.
  The mouse stays locked during a jump, and stays free when the jump starts with C held.
  Each jump pushes a history entry, and Back undoes it.
- [ ] Owner review: jump between pieces on desktop, with the mouse locked and with C held, and on a phone.
- [ ] Result you see: N and P move between pieces, and Back returns to where you were.
- [ ] Unit: every `appReduce` transition.
  A route encodes and decodes to itself.
  A key press or a press on the view during `travelling` returns to `walking`, and mouse movement does not.
  A lock that the browser ends during `travelling` opens the menu.
  Reduced motion selects a fade.
  With pieces only in bays 1, 4, and 7, Next from bay 1 goes to bay 4 and Previous goes to bay 7.
  With one piece, both buttons are hidden while the visitor is at it.
- [ ] Live: `/piece/<slug>` starts within 0.1 m of that slot's view pose, and that piece reaches `ready`.
  N, then the browser Back button, restores the earlier pose within 0.1 m.
  With the fake lock, N arrives with the mouse still locked while the mouse moves the whole time.
  With C held, two clicks on Next keep the mouse free, and releasing C locks it again.
- [ ] Perf: requests for other pieces that start before the linked piece's blob and key requests.
  Probe: the Playwright network log.
  Baseline: none before this step.
  Fails above 0.

### Step 3: `feat(ui): add index, plan map, hint, and announcements`

- [ ] Files: `src/ui/hud.ts`, `src/ui/menu.ts`, `src/ui/live-region.ts`, `src/ui/templates.ts`, `src/ui/style.css`, `src/plan/svg.ts`, `e2e/index.spec.ts`.
- [ ] Change: the menu from PR4 gains the index: the list of pieces beside a drawing of the floor plan with a marker for the visitor.
  A "3 of 10" control opens the menu, as Esc and the M key do, and it counts only bays with a piece.
  With no piece at all, it reads "Menu".
  Choosing a piece closes the menu, travels to the piece, and asks for the mouse lock again if this visitor has had it.
  A one-line hint names the controls for the input type in use and disappears after the first move.
  For a mouse, the line from PR4 stays until the first lock, and the hint then names W A S D, hold C, and Esc.
  A live region announces arrivals and loaded pieces.
- [ ] Owner review: find a piece through the menu on desktop and on a phone.
- [ ] Result you see: any piece is two actions away.
- [ ] Unit: the hint text for a mouse with and without a mouse lock, for a keyboard, and for touch.
  The map's slots equal the plan's slots.
  With three pieces, the control reads "1 of 3" at the first one, and with none it reads "Menu".
  A piece chosen in the menu with C still down starts a jump that keeps the mouse free.
- [ ] Live: by keyboard alone, M, then the arrow keys, then Enter reaches piece 7 and arrives facing it.
  An axe scan reports no serious violation.
  The live region contains "Loaded" and the title after a piece loads.
  With the fake lock, its stand-in for Esc opens the menu, and a click on piece 7 at once arrives facing it, with the mouse locked by 1,400 ms after that stand-in.
- [ ] Perf: frames drawn while the menu is open and nothing moves.
  Probe: the test hook.
  Baseline: 0.
  Fails above 0.

## PR8 feat(inspect): add inspect mode, context recovery, and reduced motion

- [ ] Depends on: PR7.
- [ ] Result when merged: you orbit a piece and read its placard, and the museum recovers once from a lost graphics context.

### Step 1: `feat(inspect): add inspect mode with placard`

- [ ] Files: `src/engine/orbit.ts`, `src/engine/input.ts`, `src/engine/frame.ts`, `src/ui/placard.ts`, `src/ui/menu.ts`, `src/ui/hud.ts`, `src/ui/style.css`, `src/app/machine.ts`, `src/exhibits/kinds.ts`, `e2e/fake-lock.js`, `e2e/inspect.spec.ts`.
- [ ] Change: near a view pose, a page button and the E key open inspect.
  The menu's list of controls gains E.
  The camera moves to frame the piece, and the placard shows the title, year, and description and takes focus.
  A key press also acts while the placard has focus.
  `camera-controls` orbits and zooms within the limits in the `KINDS` table.
  An object orbits freely above the floor.
  A diorama's camera stays in front of the open face.
  Opening inspect releases the mouse lock, so the cursor is free for the drag, the placard, and Close.
  Esc, Close, and Back restore the stored pose.
  Esc does so when the key comes up, because Chrome and Firefox also end a lock when Esc comes up.
  Each then asks for the mouse lock again if this visitor has had it, and a refusal shows "Click to look around".
  The room stays drawn.
- [ ] Owner review: orbit an object and look into a diorama, on desktop and on a phone.
  In desktop Chrome, Safari, and Firefox, go in from a locked mouse and leave by Esc, by Close, and by Back.
  One normal press of Esc ends in the walk, and the menu stays closed.
  In Firefox, read the placard for ten seconds and then press Esc, and expect at most one extra click.
- [ ] Result you see: you turn a piece by drag, keys, or pinch, read its placard, and return to the same spot.
- [ ] Unit: no reachable orbit state passes a diorama's open face, enters an object's bounding sphere, or goes below the floor.
  `inspecting` does not want the mouse lock, and Esc returns from it to `walking` and not to the menu.
  With C still down, it returns to `walking` with C held.
- [ ] Live: Esc, Close, and Back each restore the pose within 0.000001.
  A diorama never shows its back at any orbit limit.
  Focus returns to the canvas on exit.
  The fake lock now also ends a lock when Esc comes up.
  With it, E from a locked walk frees the mouse, and an Esc press of 100 ms restores the pose within 0.000001 with the mouse locked again and the menu closed.
- [ ] Perf: shader programs compiled on entering inspect.
  Probe: the change in `renderer.info.programs` length through the test hook.
  Baseline: 0.
  Fails above 0.

### Step 2: `feat(resilience): add context-loss recovery and reduced motion`

- [ ] Files: `src/app/main.ts`, `src/app/machine.ts`, `src/app/lock.ts`, `src/engine/engine.ts`, `src/engine/loop.ts`, `src/exhibits/host.ts`, `e2e/resilience.spec.ts`.
- [ ] Change: when the graphics context is lost, the app pauses, and the page releases the mouse lock and asks for no lock until the context is back.
  When it is restored, the app rebuilds the building, unloads every exhibit, and lets the streaming rule load the wanted pieces again.
  The view then shows "Click to look around" to a visitor who had the lock.
  A second loss in one visit ends in `plain` mode with a Reload button.
  Under `prefers-reduced-motion`, glides become fades and the poster swap is instant.
- [ ] Owner review: turn on reduced motion and try jumps and inspect.
- [ ] Result you see: a phone that drops the graphics context recovers by itself once.
- [ ] Unit: the transitions into and out of a lost context.
  The second loss goes to `plain`, which does not want the mouse lock.
- [ ] Live: a forced loss through `WEBGL_lose_context` recovers, and the current piece returns to `ready`.
  With the fake lock, the forced loss frees the mouse and opens no menu, and a click on the view before the restore asks for no lock.
  With reduced motion emulated, no glide plays and the pose changes in one frame.
- [ ] Perf: time from context restore to the current piece `ready`, on the Mac.
  Probe: the test hook.
  Baseline: the first-load time for the same piece.
  Fails over 5 s.

## PR9 chore(launch): publish ten real pieces and go live

- [ ] Depends on: PR6, PR8, and owner decisions 1, 2, 14, and 16 to 21.
- [ ] Files: `content/**`, `cloudflare.config.ts`, `.github/workflows/deploy.yml`, `src/shared/limits.ts`, `docs/runbook.md`.
- [ ] Change: all ten real pieces, which replace the last placeholder cubes.
  The custom domain, with `museum.origin` set to it and `workersDev` off, so the domain is the only public address.
  Access switched from all traffic to Previews only.
  The manual production trigger and the lock check removed.
  One WAF rate-limit rule on `/api/` at 100 requests per 10 s per address, set in the Cloudflare dashboard and recorded in the runbook.
- [ ] Owner action: measure, stage, and publish the other eight pieces, approve each in `pnpm dev:content`, choose the domain, switch Access, and set the WAF rule.
- [ ] Result you see: the public museum at its real address.
- [ ] Unit: the real manifest validates against the plan with exactly ten pieces and ten different slots.
  If owner decision 21 becomes yes, the number ten changes to the number that the owner chose.
- [ ] Live, before the switch, on locked production: every item of "Done means" in the design document that a visitor can observe is checked on both phones and in desktop Chrome, Safari, and Firefox.
  That includes the ten-minute walk past all ten pieces with no page reload.
  Items that the owner can observe were checked in the PRs that built them.
  In the three desktop browsers, the owner also repeats the mouse lock checks of PR4 step 4, jumps with N, picks a piece in the menu, reads a placard for ten seconds, and leaves inspect by Esc, by Close, and by Back.
- [ ] Live, after the switch: `museum verify --site` passes against the domain.
  The production audit passes against the live URL: no response starts with `glTF`, no `observe` event fires, and there is no test hook.
  A request without credentials gets the page on the domain and the Access sign-in redirect on a Preview URL.
  A link to one piece, pasted into a chat app, previews with that piece's image.
- [ ] Perf: 95th percentile frame time on the `?perf=1` lap with ten real pieces, on each phone, on locked production.
  Probe: the lap's on-screen report, which must show ten pieces `ready`.
  Baseline: the PR6 numbers.
  Fails over 40 ms.
  Also record the time from entering a bay to its piece `ready`, on a lap walked from the entrance with Chromium throttled to 9 Mbit/s.

## What stays unproven after this plan is written

- The real models.
  They do not exist yet, so every limit is a guess until PR6.
  Nobody knows when the first one arrives, and only PR6 and PR9 wait for it.
- Any real phone.
  The first phone check is PR3 step 1, the first with ten heavy models is PR5 step 3, and the first with real art is PR6.
- Firefox.
  Only the mouse lock prototypes ran in it.
  PR2 step 1 is the first test of the encrypted path there.
- The mouse lock in a real browser window.
  Every automated check uses a fake lock, unless the container trial in PR4 step 4 adds a real one in Firefox.
  No run held a real lock in Safari.
  The owner's hand check in PR4 step 4 is the first real test, and PR9 repeats it.
- The retry after Chrome's wait.
  It was granted in headless Chromium after a protocol Esc key, and nobody has tried it after a real Esc key in a Chrome window.
  The hand check in PR4 step 4 covers it.
- Look speed that feels the same in every browser.
  Browsers do not agree on the unit of mouse movement.
  Firefox also has an open report of sudden jumps in the movement, and nothing in this plan limits one.
- The plain three.js engine with ten exhibits.
  The prototypes drew at most two boxes, and one of them used React Three Fiber.
- A deployed Worker.
  Throughput, CPU on the free plan, browser caching of blobs, and `404-page` behaviour are first measured in PR3 step 1.
- The Cloudflare setup that this plan leans on: a Preview bound to its own bucket and secret, Access on all traffic and later on Previews only, and a lifecycle rule.
  Each comes from Cloudflare's docs, and PR3 step 1 is the first time anyone sets it up.
- The new `cf` toolchain.
  PR1 step 1 names the fallback.
- The lint thresholds for light intensity.
  They come from two measured exports, and a Standard-mode light under 1.84 W still passes.
- The colour match between Blender and the browser.
  The owner judges it by eye in PR6.
- How the controls feel to anyone but the owner.
  The research asks for a trial with five people, including one who is prone to motion sickness.
  This plan does not schedule one.
- Whether a 3 m case is the right size when walked past.
  The owner decides in PR5 step 1.
