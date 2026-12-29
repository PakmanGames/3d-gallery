# Design of the 3D gallery

This document explains what the 3D gallery is, how it is built, and why.
The build order is in [the implementation plan](plan.md).

## Evidence labels

Each claim that a decision rests on carries one label.

- **Measured** means a prototype or a script produced the result on 2026-12-27 or 2026-12-28.
- **Verified** means a primary source or a command confirmed the fact on one of those days.
- **Inferred** means the claim follows from verified facts, but nobody ran it.
- **Guess** means a starting value that a later PR must measure.

The evidence is in `.scratch/`, which git ignores.
Keep that folder until the PRs that cite it have landed.

- `.scratch/research/verification.md` lists every refuted claim.
  Read it before any other research file.
- `.scratch/research/{stack,protection,cloudflare,assets,navigation}.md` are the five research reports.
- `.scratch/spike-crypto/REPORT.md` is the encryption prototype.
- `.scratch/spike-diorama/REPORT.md` is the scene-in-a-box prototype.
  Run it with `pnpm dev` in that folder.
- `.scratch/spike-pointerlock/REPORT.md` is the mouse lock prototype.
- `.scratch/controls/design-delta.md` says how three competing control designs became one.
  `.scratch/controls/merged-probe/` is that one as running code.
  A later review changed the design, and this document wins where they differ.
  Neither of them has the retry by timer, the R key, `cDown`, the present focus rules, or Esc on key-up in inspect.
  `.scratch/recheck4/retry/probe/` is the same code with the retry.
  `.scratch/recheck3/digest.md` lists the findings of that review.
- `.scratch/arena/candidate-{1,2,3}/DESIGN.md` are the three competing designs that this document merges.
- `.scratch/arena/candidate-2/proof/` is runnable reference code for the encrypted path from local R2 to a drawn model.
- `.scratch/interrogate/digest.md` lists the 52 review findings that this text answers, each with the command that proved it.

All prototype code is throwaway.
Nothing ran on a real phone, on a deployed Worker, or on the owner's real models.

## What version 1 is

Version 1 is a public website where a visitor walks through a museum in first person and views 10 pieces.
The owner makes the pieces in Blender and exports them as `.glb` files.
No piece exists yet.
Ten numbered cubes made in Blender stand in for the pieces, and a grey box stands in any bay that has no piece at all.
The models never enter the git repo.
They live in a private Cloudflare R2 bucket as encrypted files, and the browser decrypts them when the visitor walks near.

### In scope

- A ring-shaped building with 10 bays, generated from one floor plan data file.
- Walking with keys and a locked mouse on a desktop, as in a first-person game.
  Esc opens a menu, and holding C frees the mouse.
  A drag turns the view whenever the mouse is not locked.
- Walking with tap-to-go, drag-to-look, and Next and Previous buttons on a phone.
- Two exhibit kinds: an `object` on a plinth, and a `diorama` in a case with one open face.
- A grey box in each bay that has no piece.
- Loading by bay order under a GPU memory budget, with a poster, progress, and a Retry button per bay.
- Inspect mode, a menu that holds the index with a plan drawing, and a static page per piece that needs no JavaScript and no WebGL.
- One encrypted file format, one Worker, and one command-line tool with `measure`, `stage`, `publish`, and `verify`.
- One private R2 bucket for the pieces, and a second for the synthetic test pieces that Previews show.

### Cut from version 1

- React Three Fiber, drei, any UI framework, and post-processing.
- A start screen, a crosshair, an on-screen joystick, a settings panel, a gamepad, and visited marks.
- Realtime shadow maps, glass materials, and lightmaps.
- Animation playback, viewpoints inside a diorama, and walking inside a diorama.
- Adaptive quality and a second asset quality tier.
- A rate-limit binding, Turnstile, wrapped keys, Workers Cache, Range resume, multipart upload, and worker-thread decryption.
- The Blender-made building, audio, multiplayer, WebXR, analytics, and translations.

Each cut item has a reason in [Decisions and their reasons](#decisions-and-their-reasons) or in the research.
Three cut items come back only if a measurement fails: a smaller texture tier for phones (PR6), Workers Cache (PR3), and animation playback (PR6).

### Done means

A visitor can observe the following.

1. `/` shows the title and ten linked posters as HTML, then becomes the walkable entrance, with no Enter button.
2. Walking never passes through a wall, a plinth, or a case.
3. Each bay shows its poster, then its piece.
   A failed piece offers Retry while the other nine work.
4. A diorama's lights change no pixel of the museum, nothing sticks out of a case, and no case shows the back of its set.
5. Inspect opens with the E key or a tap.
   Esc, the Close button, and the browser Back button return to the exact spot.
6. `/piece/<slug>` starts in front of that piece.
   An unknown slug returns status 404 with a list of the pieces.
7. Without JavaScript or without WebGL, every piece is readable as an image and text.
8. Every page names the artist, the copyright line, and a contact address.
9. Standing still draws zero frames.
10. On the two reference phones, a ten-minute walk past all ten pieces never reloads the page.
11. No network response is a readable `.glb`, and a listener on the three.js devtools hook receives nothing.
12. On a desktop, a click on the view locks the mouse, and moving the mouse then turns the view.
    Esc frees the mouse and opens a menu.
    Holding C frees the mouse and holds the view still until C is released.

The owner can observe the following.

13. `pnpm museum measure piece.glb` prints the numbers for one model and a verdict against the limits.
14. `pnpm museum stage <slug> piece.glb --poster render.png` and then `pnpm museum publish <slug>` leave one encrypted object in R2 and one changed `asset.json`.
15. CI fails when a model file or a key file is committed.
    A clean clone passes every test with no Cloudflare account.
16. With the generated building replaced by an empty stub, every exhibit still mounts, loads, and unloads.
17. A bay with no piece shows a grey box, and the visitor cannot walk through it.

## What the encryption does and does not do

The goal is to stop people from taking a model and posting it as their own.
No browser design reaches that goal fully, because the browser must hold the decrypted model to draw it.
With every defence in the protection research switched on, a hook on the WebGL `bufferData` call still recovered exact vertex positions (measured).

| Who | What they try | What version 1 does about it |
| --- | --- | --- |
| Casual visitor | Right-click, the network tab, a direct link to a `.glb` | No response is a readable model. The buckets are private and hold only ciphertext. |
| Someone with a model grabber | A browser extension that listens on the three.js devtools hook, or a downloader that collects model URLs | The build removes the hook, and a listener then captures nothing (measured). Another website cannot fetch a key. |
| Someone with a capture tool or a script | A frame debugger such as Spector.js, a hook on WebGL calls or on `crypto.subtle.decrypt`, code pasted into the console, or a short script that sends the `Origin` header | Nothing stops this. Code pasted after load fetched the key and decrypted the exact published file in Chromium and WebKit (measured). They get the display copy. |

Version 1 does eight things.

1. R2 is private and holds only encrypted display copies, named by the SHA-256 of their ciphertext.
2. One CLI builds every published file.
   It enforces size limits, strips names, custom properties, and cameras, and writes the copyright line.
3. Each file is encrypted with AES-256-GCM in 1 MiB chunks, under its own key.
   The key is derived with HKDF from a master secret that exists in three places: the production Worker's secret, a git-ignored key file on the owner's machine, and the owner's password manager.
4. The Worker returns a file key only for a hash in the deployed manifest, and only to a request whose `Origin` header names this site.
   That stops other websites and tools that send no header.
   A script that adds the header gets the key (measured).
5. The build defines `__THREE_DEVTOOLS__` as `undefined`.
   This step is mandatory: without it, three.js hands the live `GLTFLoader` to any listener, which then reads the decrypted file (verified on 0.187.0 and 0.188.0).
   A test on the production build asserts that no `observe` event of any type fires.
6. The published file is a display copy.
   Textures above the cap, 2048 px by default, are reduced, and names, custom properties, cameras, and animations are removed.
   Geometry is never reduced, so a piece exported at or under the cap ships at full detail.
   The `.blend` file never leaves the owner's machine.
7. Each `asset.json` records the SHA-256 of the exported `.glb`.
   The hash helps only if the owner keeps that exact file, and only with a date that someone else vouches for, such as the push to GitHub.
   A git commit date proves nothing, because the committer sets it (measured).
8. Every page names the artist, the copyright line, and a contact address for takedown requests.

Version 1 skips the following, on purpose.

- Capturing the native `crypto.subtle.decrypt` at startup defeats only a decrypt hook that is pasted after load.
  Pasted code can request the key itself (measured), so the capture buys nothing.
- Right-click blocking, WASM decryption, shuffled file containers, and vertex-noise watermarks add work and stop nobody in the table above.
- Wrapped keys hide the key from the network tab, but they did not stop a decrypt hook (measured).
  They can be added later with no re-upload.
- A rate limit cannot tell a visitor from a thief, because a normal visit fetches all ten keys.
- Pixel streaming is the only design that never sends the model.
  It needs a GPU server for every one or two visitors.

The residual risk, in plain words: anyone who writes a few lines for this site can copy the display file, and a skilled person can copy whatever the browser draws.
The encryption stops casual copying and the two model grabbers that the research found: a `.glb` network sniffer and the three.js devtools listener.
A WebGL capture tool, such as a frame debugger, still sees what is drawn.
The owner controls two things: what a copy contains, which is the display file without the Blender setup, and what the owner can prove afterwards.

The GitHub repo is public today (verified).
The models never enter it.
A piece's poster, text, and hashes do.
The push that adds a piece publishes them at that moment, whatever the website does.

## Stack

PR1 pins exact versions and commits the lockfile.
The versions below were current on 2026-12-27 (verified with `npm view`).

| Part | Choice | Version |
| --- | --- | --- |
| 3D engine | three.js on the WebGL2 renderer, with a hand-written frame loop | three 0.188.0 |
| Interface | Page HTML and TypeScript, no UI framework | |
| Inspect camera | camera-controls | 3.1.2 |
| Build | Vite | 8.4.6 |
| Language | TypeScript | 7.1.2 |
| Lint and format | Biome | 2.6.12 |
| Hosting | One Cloudflare Worker with static assets, built by `@cloudflare/vite-plugin` and deployed by the `cf` CLI | plugin 2.2.3, cf 1.4.0 |
| Storage | Two private R2 buckets: `museum-pieces` for real pieces and `museum-fixtures` for synthetic test pieces | |
| Lock before launch | Cloudflare Access on the Worker | |
| Tests | Vitest, `@cloudflare/vitest-plugin`, Playwright | Vitest 5.1.2, Playwright 1.66.1 |
| Asset pipeline | glTF Transform SDK, KTX-Software `ktx` binary, Meshopt | 4.5.1, 4.4.2 |
| Runtime | Node 24 and pnpm 12 | |

## Architecture

### Modules

Each module has one job and one rule about what it must not do.

| Module | Owns | Must not |
| --- | --- | --- |
| `src/shared` | File container, key derivation, manifest schema, limits | Import three.js, the DOM, or Node APIs |
| `src/worker` | The two `/api` routes | Buffer or transform blob bytes |
| `cli` | Measure, lint, optimise, encrypt, upload, verify | Write plaintext model bytes inside the repo |
| `src/plan` | Floor plan data, validation, collision | Import three.js |
| `src/engine` | Renderer, frame loop, input, camera pose, museum light | Touch the DOM outside the canvas, except to listen for input |
| `src/shell` | The visible building | Import `src/exhibits` |
| `src/exhibits` | Furniture, placeholder boxes, piece scenes, loading, disposal | Import `src/shell` |
| `src/app` | Mode machine, router, mouse lock, the one state store | Hold three.js objects |
| `src/ui` | HTML templates, the HUD, the placard, the menu | Read the scene |
| `vite` | Manifest assembly and page prerendering | Run in the browser |

Biome's `noRestrictedImports` rule enforces the import rules in CI, and `noNodejsModules` covers bare Node names such as `fs`.
A planted import from `src/shell` to `src/exhibits` failed lint under Biome 2.6.12 (measured).

The browser app has two halves.
The engine is imperative three.js code that owns the frame loop.
The interface is page HTML that the same template functions produce at build time and update in the browser.
One small store module joins them.
The engine writes snapshots, the interface sends events, and per-frame values stay in the engine.

### Fixtures and real content never mix

The project has two worlds.
The Worker code and the binding names are the same in both, and only the values differ.

| | Fixture world | Real world |
| --- | --- | --- |
| Models | Synthetic, generated by code | The owner's pieces |
| A bay with no piece | Does not occur, because ten fixtures fill ten bays | Shows a grey box |
| Manifest source | A generated, git-ignored fixture folder | `content/` |
| Master key | A public constant in `fixtures/key.ts`, passed in the environment | A secret on the production Worker and in the owner's git-ignored `.dev.vars.content` |
| Bucket | Simulated on the local disk, and `museum-fixtures` for Previews | Simulated on the local disk as staging, and `museum-pieces` for production |
| Where it runs | Tests, `pnpm dev`, and every Preview | `pnpm dev:content`, which runs Vite in `content` mode, and production |

A Preview therefore holds no secret and no artwork.
A blob from one world fails its tag check under the other world's key (measured).
The real key never sits in a file named `.dev.vars`.
That file overrides the fixture key for every local server, which would break the fixture world on the owner's Mac (measured).

### Who owns each piece of state

| State | Owner |
| --- | --- |
| Piece text and display tuning | The owner, in `content/pieces/<slug>/piece.json` |
| Hash, salt, bounds, and stats of a published file | `museum stage`, in `content/pieces/<slug>/asset.json` |
| Encrypted files | `museum publish`, in the bucket. Objects are immutable. |
| Master key | The owner. It is the production Worker's secret `MASTER_KEY_V1` and a line in the owner's git-ignored `.dev.vars.content`. |
| Fixture key | The repo, as a public constant. Tests, `pnpm dev`, and Previews use it. |
| Floor plan | `src/plan/museum-plan.ts` |
| Camera pose | `src/engine/walk.ts`, or `src/engine/orbit.ts` while inspecting |
| Environment map, tone mapping, and museum light | `src/engine/engine.ts` |
| App mode | `src/app/machine.ts` |
| Mouse lock | The browser. `src/app/lock.ts` asks it for what the app mode wants, and reports a lock that the browser ended. |
| Load state of each piece | `src/exhibits/load-machine.ts` |
| Address bar | `src/app/router.ts`, derived from the app mode |
| GPU resources of a piece | That piece's exhibit host in `src/exhibits/host.ts` |
| When a frame is drawn | `src/engine/loop.ts` |

### Data shapes

The piece manifest has two files per piece with different writers, so neither tool overwrites the other.

```ts
// src/shared/manifest.ts
type Slug = string & { readonly __brand: "Slug" };          // ^[a-z0-9-]{1,40}$, the URL segment
type SlotId = string & { readonly __brand: "SlotId" };      // "bay-01" .. "bay-10"
type Sha256Hex = string & { readonly __brand: "Sha256Hex" }; // 64 lowercase hex characters
type Vec3 = readonly [number, number, number];

/** content/museum.json. Written by the owner. */
interface MuseumInfo {
	title: string;
	artist: string;
	copyright: string;                   // shown on every page and written into every published file
	contact: string;                     // address for takedown requests
	origin: string;                      // site address for canonical links and share images; the workers.dev address until launch
}

/** content/pieces/<slug>/piece.json. Written by the owner. */
interface PieceText {
	title: string;
	year: number;
	description: string;                 // placard and page text
	alt: string;                         // written visual description for screen readers
	slot: SlotId;                        // unique across pieces
	kind: "object" | "diorama";
	light: "studio" | "own";             // museum lights the piece, or the piece lights itself
	fit: { turnY: number; scale: number; lightGain: number }; // degrees; 1 = fit the slot; 1 = as exported
}

/** content/pieces/<slug>/asset.json. Written only by `museum stage`. */
interface PieceAsset {
	blob: Sha256Hex;                     // SHA-256 of the ciphertext = R2 object key = URL segment
	bytes: number;                       // ciphertext length
	plainBytes: number;                  // must equal the container header
	plainSha256: Sha256Hex;              // of the optimised glb; `museum verify` decrypts and compares
	sourceSha256: Sha256Hex;             // of the exported glb, which the owner keeps
	pipeline: number;                    // optimiser settings version
	keySalt: string;                     // base64 copy of the container's salt, so the key route needs no R2 read
	keyVersion: 1;                       // selects the Worker secret MASTER_KEY_V<n>
	bounds: { min: Vec3; max: Vec3 };    // metres, glTF axes, measured after optimisation
	stats: { triangles: number; drawCalls: number; textures: number; lights: number; gpuBytes: number };
}

/** Assembled and validated at build time by vite/content.ts. Bundled into the page, the Worker, and the prerendered HTML. */
interface Piece extends PieceText { slug: Slug; poster: string; asset: PieceAsset }
interface Manifest { museum: MuseumInfo; pieces: readonly Piece[] }
```

The encrypted file describes itself, so the master key and the file are enough to decrypt it.

```
src/shared/container.ts, format 1. Integers are little-endian unless noted.

offset  size  field
0       4     magic "G3DE"
4       1     format version = 1
5       3     reserved, zero
8       4     chunkBytes, u32, 1,048,576 plaintext bytes per chunk
12      8     plainBytes, u64
20      16    keySalt, random for every encryption
36      8     noncePrefix, random for every encryption
44      ..    chunks: ciphertext (the last may be shorter), each followed by a 16-byte GCM tag

chunks = max(1, ceil(plainBytes / chunkBytes)), so an empty file is one empty chunk and 60 bytes long
master = MASTER_KEY_V<keyVersion>: 64 lowercase hex characters from `openssl rand -hex 32`, decoded to 32 bytes
key    = HKDF-SHA256(ikm = master, salt = keySalt, info = "museum/blob/v1"), used as AES-256-GCM
nonce  = noncePrefix || u32be(chunk index)
aad    = header bytes 0..43 || u32be(chunk index) || 0x01 for the last chunk, else 0x00
```

The reader rejects a file before it allocates memory unless the magic and version match, `plainBytes` equals the manifest value, and the blob is no larger than `LIMITS.maxBlobBytes`.
It also rejects a truncated file, trailing bytes, and reordered chunks.
`src/shared/keys.ts` rejects a master key in any other format, so a weak or misread key fails loudly.

The floor plan is pure data, and the building is one function of it.

```ts
// src/plan/types.ts (no three.js)
type Vec2 = readonly [x: number, z: number];   // metres on the floor
interface Pose2 { at: Vec2; yaw: number }       // radians
interface Wall { a: Vec2; b: Vec2 }
interface Slot {
	id: SlotId;
	order: number;      // 1..10: bay number, Next and Previous order, loading neighbours
	at: Vec2;           // centre of the reserved volume's footprint
	yaw: number;        // direction the front of the exhibit faces
	sill: number;       // height of the volume's floor above the museum floor
	size: Vec3;         // reserved volume: width, height, depth. Its footprint is solid for collision.
	view: Pose2;        // where a visitor stands to look. Validated as free floor that faces the slot.
}
interface FloorPlan {
	walls: readonly Wall[];   // collision truth. In version 1 the generated building also extrudes these.
	wallThickness: number;
	ceiling: number;
	slots: readonly Slot[];
	spawn: Pose2;
}

// src/shell/shell.ts: the whole contract between a building and the rest of the app.
interface Shell { readonly object: THREE.Object3D; dispose(): void }
type ShellFactory = (plan: FloorPlan) => Promise<Shell>;
```

A slot carries no exhibit kind.
The exhibit brings its own furniture, so the building never needs an opening that depends on a piece.

A slot with no piece gets one plain grey box, drawn from code by `src/exhibits/placeholder.ts`.
The box is as wide and as deep as the slot's solid footprint, so the visitor sees what stops them.
It is 1 m tall (guess).
A box is not a piece.
It has no plaque, poster, page, link, file, or inspect mode, and no list, count, or load rule includes it.

```ts
// src/exhibits/kinds.ts: everything that differs by kind lives in this one table.
type ExhibitKind = "object" | "diorama";
interface KindSpec {
	furniture: "plinth" | "case";     // case = opaque back, sides and top, one open face
	clipToSlot: boolean;              // true for a diorama: clipping planes at the case interior
	orbit: {
		azimuth: "free" | readonly [min: number, max: number];
		polar: readonly [min: number, max: number];
		stopAt: "bounding-sphere" | "open-face";
	};
}
declare const KINDS: Record<ExhibitKind, KindSpec>;
```

Each exhibit has one load state, and a pure reducer is the only code that changes it.

```ts
// src/exhibits/load-machine.ts
type LoadState =
	| { s: "idle" }                                        // poster shown
	| { s: "fetching"; received: number; total: number }   // blob and key in flight; chunks decrypt as they arrive
	| { s: "preparing" }                                   // parse, fit, light scale, compile, texture upload
	| { s: "ready" }                                       // model shown, poster faded out
	| { s: "failed"; why: FailWhy; attempts: number };
type FailWhy =
	| "network"   // fetch rejected or stalled
	| "busy"      // 429, 5xx, Error 1027, or any body that is not an octet-stream
	| "stale"     // 404: this tab's manifest is older than the deploy; prompt to reload
	| "corrupt"   // bad magic, length, or tag
	| "timeout";  // preparing took too long; a blocked texture transcoder ends here
type LoadEvent =
	| { e: "want" } | { e: "unwant" } | { e: "retry" }
	| { e: "progress"; received: number } | { e: "decrypted" } | { e: "prepared" }
	| { e: "error"; why: FailWhy };
declare function loadReduce(state: LoadState, event: LoadEvent): LoadState;
// idle -want-> fetching -decrypted-> preparing -prepared-> ready -unwant-> idle
// fetching | preparing -unwant-> idle    (abort; a generation token discards and disposes a late result)
// fetching | preparing -error-> failed   (network and busy retry once after 2 s by themselves)
// failed -retry-> fetching               (never from "stale")
```

One pure function decides which pieces are loaded.
Whatever it does not return is unloaded, so there is no cache to manage.

```ts
// src/exhibits/streaming.ts
// Only slots that hold a piece take part. With no piece at all, the result is empty.
// current = the slot whose view pose is nearest. It changes only when another slot is nearer by 1.5 m.
// order   = [deep-link target if any, current, next, previous, next + 1, previous - 1, ...]. The ring wraps 10 -> 1.
// result  = the longest prefix of `order` whose summed gpuBytes fits the device budget. The current slot is always included.
// Loads start in the order of the result, so a deep-link target's blob and key are the first two requests.
declare function wanted(
	plan: FloorPlan, pose: Pose2, previousCurrent: SlotId | null,
	gpuBytes: ReadonlyMap<SlotId, number>, budget: number, target?: SlotId,
): SlotId[];
```

The app mode is one tagged union, so a state such as "inspecting with no piece" cannot be written.
No mode records whether the mouse is locked, because the browser owns the lock and can end it at any moment.
A mode only says whether the page wants the lock.

```ts
// src/app/machine.ts
type Pose = { at: Vec2; yaw: number; pitch: number };
type AppMode =
	| { m: "booting" }                                            // static HTML visible
	| { m: "plain"; why: "no-webgl" | "no-crypto" | "context-lost" | "boot-error" }  // static HTML stays
	| { m: "walking"; freed: boolean }                            // freed means C is held, so the mouse is free and the pose stands still
	| { m: "travelling"; to: Pose2; how: "walk" | "fade"; then: "walking" | { inspect: Slug }; freed: boolean }
	| { m: "inspecting"; slug: Slug; back: Pose }                 // the mouse is free
	| { m: "menu" };                                              // the mouse is free, the pose stands still, and the index is here
type ControlEvent =
	| { e: "lock-lost" }                                          // the browser ended a lock that the page did not release
	| { e: "free-down" } | { e: "free-up" }                       // C, once the visitor has had the lock; a lost window counts as a release
	| { e: "esc" }                                                // an Esc key press that reached the page
	| { e: "menu" } | { e: "resume" }                             // M or the "3 of 10" control; the Resume button
type AppEvent = ControlEvent | NavEvent;                          // NavEvent: boot, fail, jump, cancel, arrive, inspect, close
type Route = { r: "home" } | { r: "piece"; slug: Slug; inspect: boolean };
declare function appReduce(
	mode: AppMode, event: AppEvent,
	ctx: { plan: FloorPlan; manifest: Manifest; reducedMotion: boolean; cDown: boolean },   // cDown: C is down, and the visitor has had the lock
): { mode: AppMode; effects: Effect[] };   // effects: push a URL, glide, fade, move focus, announce
declare function wantsLock(mode: AppMode): boolean;   // walking or travelling, and not freed
// walking | travelling -lock-lost-> menu              (not while freed, because that is the page's own release, reported late)
// walking | travelling -esc or menu-> menu
// menu -menu or resume-> walking                      (freed when C is still down)
// walking | travelling -free-down-> walking, freed    (C stops a jump)
// walking | travelling -free-up-> the same mode, not freed
// walking | travelling | menu -jump-> travelling      (freed when C is down, so a click on Next with C held keeps the mouse free)
// travelling -cancel-> walking                       (a key press or a press on the view; never mouse movement)
// travelling -arrive-> walking, or inspecting when `then` says so
// inspecting -esc or close-> walking, at `back`       (freed when C is still down)
// menu -esc-> menu                                    (Safari can deliver one press twice, which must not open and close it)

// src/app/lock.ts: keeps the browser's mouse lock equal to wantsLock(mode).
// It asks once more, by timer, when a request is refused within 1,250 ms of a lock that the browser ended.
// While the graphics context is lost it holds no lock and asks for none, whatever the mode wants.
interface MouseLock {
	readonly canLock: boolean;                       // false in Safari on iPhone and iPad
	sync(mode: AppMode): void;                       // after every appReduce, inside the visitor's own click or key handler
	click(): void;                                   // a mouse press on the view that did not move
	contextLost(lost: boolean): void;                // true releases the lock and opens no menu; false sets needsClick for a visitor who had the lock
	view(): { locked: boolean; hadLock: boolean; needsClick: boolean };  // for the input code and the hint
}
declare function connectLock(canvas: HTMLCanvasElement, onLost: () => void, onChange: () => void): MouseLock;
```

Every number below is provisional.
The real models do not exist yet, so the owner builds them to fit these numbers.
PR5 tests the numbers on real phones with generated models, and PR6 locks them with two real pieces.

```ts
// src/shared/limits.ts
export const LIMITS = {
	maxBlobBytes: 64 * 2 ** 20,   // hard, counted on the ciphertext: stage refuses and the reader refuses (guess)
	chunkBytes: 2 ** 20,          // measured: lowest memory and shortest main-thread blocks
	piece: {                      // guess, from the asset research; `texture` is owner decision 4
		object:  { blobBytes: 8 * 2 ** 20,  triangles: 250_000, drawCalls: 50,  gpuBytes: 40e6, texture: 2048 },
		diorama: { blobBytes: 16 * 2 ** 20, triangles: 400_000, drawCalls: 100, gpuBytes: 80e6, texture: 2048 },
	},
	tier: {                       // "compact" = coarse pointer and short side under 600 CSS px, decided once at boot (guess)
		compact: { residentGpuBytes: 160e6, pixelRatio: 1.5 },
		full:    { residentGpuBytes: 480e6, pixelRatio: 2 },
	},
	load: { fetches: 2, preparing: 1, stallMs: 15_000, prepareMs: 20_000 },
	visitor: { radius: 0.35, eye: 1.6, speed: 2.5, maxSubstep: 0.175,   // substep = half the radius (measured: 0 escapes in 2,000,000 steps)
		look: 0.002, turn: Math.PI / 2 },   // radians per pixel of a locked mouse; radians per second for the arrow keys (guess)
	fitMargin: 0.98,              // a piece is fitted to 98% of its slot so clipping never cuts an exact-fit face (measured)
	initialJsGzipBytes: 300_000,  // the reference proof measured 262 kB
} as const;
```

### How a frame is drawn

`src/engine/frame.ts` is the only place that draws.

1. Drain input into one intent.
   Mouse movement joins it only while the mouse is locked or pressed.
2. Advance the camera pose with the reducer that the app mode selects: walk, travel, or orbit.
   While C is held, only a jump moves the pose, and while the menu is open, nothing does.
3. Run the streaming rule, which starts and stops loads.
4. Reset `renderer.info`.
   `info.autoReset` is off, so the counts cover every scene of this frame and stay readable until the next frame starts.
5. Set `renderer.clippingPlanes` to `[]` and render the museum scene: the building and the furniture.
6. Render each loaded exhibit's own scene with the same camera and the same depth buffer, without clearing.
   Before each one, set `renderer.clippingPlanes` to the case interior for a diorama and to `[]` for an object.
7. Set `renderer.clippingPlanes` to `[]` and render the posters last, so that a poster can fade out over its finished piece.
8. Stop the loop unless something needs another frame: input, a running transition, a load state change, or a resize.

Two orderings in this list were wrong in the first draft and are measured on three.js 0.188.0.
A reset after drawing left the draw-call count at 0.
Clipping planes left set after a diorama erased a poster that stood outside its case.

### The Worker contract

```
Static files use notFoundHandling "404-page". Only /api/* runs the Worker first.

GET  /api/blob/<sha256>   200 application/octet-stream, Cache-Control: public, max-age=31536000, immutable
                          The body is the R2 stream, untouched.
POST /api/key/<sha256>    200 application/octet-stream, 32 bytes, Cache-Control: no-store
                          403 {"error":"forbidden"} unless Origin equals the request URL's own origin,
                          and Sec-Fetch-Site, when sent, is same-origin
                          500 {"error":"key_unavailable"} when MASTER_KEY_V<n> is missing or malformed
either route              404 {"error":"not_found"} when the hash is not in the bundled manifest
anything else under /api  404 JSON, never HTML

interface Env { PIECES: R2Bucket; MASTER_KEY_V1: string }   // the same names in both worlds, with different values
```

## Flows

### Publish a piece

Publishing has two commands, so that building a file and making it live are separate steps.

1. The owner exports the piece from Blender with the settings in `docs/export-from-blender.md`, to a folder outside the repo, and keeps that file.
2. The owner writes `content/pieces/<slug>/piece.json`.
3. `pnpm museum measure piece.glb` prints the numbers and any problem.
4. `pnpm museum stage <slug> piece.glb --poster render.png` builds the encrypted display copy and puts it in the simulated bucket.
5. `pnpm dev:content` shows the piece in the local museum, from `content/` and with the owner's key.
   The owner tunes `fit` in `piece.json` and approves the look.
6. `pnpm museum publish <slug>` uploads the staged bytes that `asset.json` names, reads them back, and checks that they hash to their own name.
7. Merging the piece folder deploys the page, the Worker, and the manifest together to production.
   CI refuses to deploy if a manifest hash is missing from the bucket.
8. `pnpm museum verify` checks every blob and its plaintext hash in the bucket.
   With `--site <url>` it also fetches each blob and key through the site.

Production sits behind Cloudflare Access until launch, so step 7 shows a new piece to nobody but the owner before then.

```
museum stage <slug> <file.glb> --poster <image>      MASTER_KEY_V1 comes from the environment, never from argv
  1 read      the glb into memory; record sourceSha256
  2 lint      fail: validator errors, extensions three.js cannot load, KHR_materials_transmission,
                    a sun over 50, and a point or spot light over 100 (the sign of a Standard-mode export)
              warn: animation clips and skins (version 1 shows the rest pose), default-white materials
  3 optimise  dedup, weld, prune; strip names, custom properties, cameras, and animations; keep lights; write the copyright line
              resize textures to the limit; KTX2 UASTC with RDO lambda 0.5 for colour and 0.25 for normal maps
              Meshopt compression; never simplify geometry, because the artist owns it
  4 measure   bounds, stats, and gpuBytes of the result; fail over LIMITS.piece
  5 encrypt   a fresh keySalt and noncePrefix, container format 1; blob = SHA-256 of the ciphertext
  6 store     put the blob in the simulated bucket (the staging copy)
  7 write     content/pieces/<slug>/asset.json and poster.webp

museum publish <slug>
  1 check     the staged blob hashes to its name and decrypts to plainSha256 under the current key
  2 upload    put the bytes in the real bucket, unless an object of that name is already there
  3 confirm   read the object back and compare its hash
```

`stage` always builds a fresh file, so a new key, a new copyright line, or a new texture cap takes effect on the next run.
`publish` uploads exactly the bytes that `asset.json` names, so the bytes that the owner approved locally are the bytes that go live.
Running `publish` twice uploads nothing the second time.
Key rotation is `stage` and `publish` for every piece.

### First visit

1. Cloudflare serves the static `index.html` with the title and ten linked posters.
2. The script checks for WebGL2 and `crypto.subtle`.
   Without either, the page stays as it is.
3. The engine builds the building, the furniture, and the grey boxes from the floor plan, downloads no model, and puts the visitor at the spawn pose.
4. The canvas fades in with a one-line hint.
   For a mouse in a browser that can lock it, the line reads "Click or drag to look around, and press Esc to get your mouse back".
   The streaming rule loads the nearest piece.
   The loop stops when nothing changes.

### Look around with the mouse

1. Before any click, the keys walk and a drag turns the view.
   The page never asks for the mouse by itself, and a tap never asks.
2. A mouse click on the view that is not a drag asks the browser to lock the mouse.
   The cursor then hides, and moving the mouse turns the view.
3. From the first lock on, holding C releases the lock.
   The cursor works on the page buttons, and nothing changes the pose except a jump that a button or its key starts.
   Releasing C asks for the lock again.
4. Esc, a tab switch, or a lost window makes the browser end the lock, and the page opens the menu.
   The page listens for the lost lock, because Chromium and Firefox do not send it that Esc key press.
5. The menu holds a Resume button, the list of controls, and the index.
   Resume, the M key, or a chosen piece closes it, and the page asks for the lock again.
   Esc does not close it.
6. The page asks again only for a visitor who has had the lock before.
7. Chromium refuses every request for 1.25 seconds after an Esc that ended a lock.
   A request that is refused inside that time is made once more when the time is over, by a timer, and only if the page still wants the lock then.
8. When the browser refuses otherwise, or refuses that second request, the view stays usable and one line reads "Click to look around".
   Before the first lock, the line from "First visit" stays instead.
   The next click on the view asks again.

| Input | Walking, mouse free | Walking, mouse locked | C held | Menu | Inspect |
| --- | --- | --- | --- | --- | --- |
| Mouse movement | Moves the cursor | Turns the view | Moves the cursor | Moves the cursor | Moves the cursor |
| Mouse drag on the view | Turns the view | Turns the view | Nothing | Nothing | Orbits |
| Mouse click on the view | Locks the mouse. Without a mouse lock in the browser, walks there. | Nothing | Nothing | Nothing | Nothing |
| Click on a page button | Works | Not possible | Works | Works | Works |
| Wheel | Nothing | Nothing | Nothing | Scrolls the list | Zooms |
| W, A, S, D, and Shift for faster | Walk | Walk | Nothing | Nothing | Nothing |
| Up and Down | Walk | Walk | Nothing | Move through the list | Orbit |
| Left and Right | Turn the view | Turn the view | Nothing | Nothing | Orbit |
| Esc | Opens the menu | Frees the mouse and opens the menu | Opens the menu | Nothing | Goes back to the walk |
| M | Opens the menu | Opens the menu | Opens the menu | Closes it | Nothing |
| E, N, P, and R | Inspect, next, previous, retry | Inspect, next, previous, retry | Inspect, next, previous, retry | Nothing | Nothing |

The view takes focus when it appears and each time the walk goes on, so the keys work at once.
A key press acts only while the view, a button on it, the placard, or the menu has focus.
A key release always counts, so C cannot stay held after the visitor lets go of it.
A click on a page button gives focus back to the view, unless it opens the menu or inspect, because Safari on a Mac drops the focus on such a click.
The labels of Inspect, Next, Previous, Retry, and "3 of 10" name their keys, because a locked mouse cannot click them.
Touch keeps its own controls: tap to go, a one-finger drag to look, and buttons whose labels name no key.

### Walk up to a piece

1. The walk reducer advances the pose in substeps against the walls and the slot footprints.
2. The streaming rule returns the wanted slots.
   The exhibit host requests `GET /api/blob/<sha>` and `POST /api/key/<sha>` together.
3. The host checks the status, the content type, and the magic bytes, then decrypts each chunk as it arrives.
4. The host parses the model, fits it to its slot, scales its lights, compiles its shaders, and uploads its textures.
5. The poster fades out and a live region announces that the piece is loaded.
6. Pieces that the streaming rule no longer returns are aborted or disposed.

### Inspect a piece

1. Near a view pose, a page button reads "Inspect <title> (E)".
   The E key does the same.
2. The mode machine stores the return pose, and the router pushes `/piece/<slug>?view=inspect`.
   The page releases the mouse lock, so the cursor is free for the drag, the placard, and Close.
3. The camera glides to the piece, or cuts under reduced motion, and the placard takes focus.
4. The orbit keeps the camera outside an object's bounding sphere and in front of a diorama's open face.
5. Esc, Close, or Back restore the exact pose, and the page asks for the mouse lock again.
   Esc does so when the key comes up, because Chrome and Firefox also end a lock when Esc comes up.
   A second Esc opens the menu.

### Open a deep link

1. `/piece/<slug>` is a prerendered file with that piece's title, text, poster, and Open Graph tags.
2. The engine starts at that slot's view pose, and the streaming rule loads that piece first.
3. `?view=inspect` enters inspect once the piece is ready.
4. An unknown slug gets the static 404 page.

## Decisions and their reasons

| Decision | Reason | Evidence |
| --- | --- | --- |
| Plain three.js with its own frame loop, no React Three Fiber | Fiber is a React layer over the same three.js, so it adds no rendering ability. Its defaults are one scene, models loaded by URL through a cache, and automatic disposal of objects declared in JSX. This museum needs one scene per exhibit, models parsed from decrypted bytes, and explicit disposal, so each default would be bypassed. drei's `useGLTF` kept textures after unmount (16 grew to 90). Fiber also exposes the scene through the React devtools hook (5 runs of 5) and caps React below 19.4. three.js alone is 155 kB gzip, against 338 kB with Fiber and drei. The cost is that mounting, disposal, and UI updates are written by hand. All three competing designs dropped Fiber independently. | Measured (the texture count, the devtools leak, the peer range, the sizes). Fiber's defaults come from its docs. The plain engine itself is proven only in the reference proof. |
| three.js 0.188.0 | Only the `postprocessing` package excluded it, and post-processing is cut. The colour, light, and diorama measurements ran on it. | Verified |
| No UI framework | The interface is a hint, three buttons, a placard, and a menu that holds the index. The same template functions write the static pages and update them. | Inferred. The reference proof's script was 262 kB gzip with three.js. |
| Chunked AES-256-GCM with 1 MiB chunks, decrypted on the main thread as the stream arrives | At 200 MB, whole-file decryption peaked at 808 MB of memory against 227 MB. Chromium runs `decrypt` on the calling thread, and streamed chunks never blocked it for 50 ms. | Measured (360 runs, Chromium). Firefox and phones not run. |
| Fixtures and real content never share a key or a bucket | A Preview then holds no secret and no artwork, tests need no credentials, and CI never holds the production key. | Measured (a blob under one master key is rejected under another). The Preview bindings follow Cloudflare's docs and are unproven until PR3. |
| `museum stage` builds and `museum publish` uploads | One command that did both had to detect an unchanged piece, and review broke that rule twice. With two commands there is no rule. `stage` always builds a fresh file, and `publish` uploads the exact bytes that the owner approved. | Design choice, after two measured failures of the rule |
| Production sits behind Cloudflare Access until launch | Real pieces reach production at PR6, while the site is still unfinished, and a `workers.dev` address is public by default. | Verified (Cloudflare docs and the installed `cf` code) |
| One `THREE.Scene` per exhibit | A piece's lights changed 0% of museum pixels. In a shared scene they changed 100%. | Measured |
| Clipping planes at the case, with a 2% margin | Oversize content flooded the room without planes. At an exact fit, a scale of 1.0001 erased a face. | Measured |
| Not the portal technique | It draws the same picture but costs about 124 MB of GPU memory per box at 1080p. | Measured (calculated from recorded allocations) |
| Staging rejects `KHR_materials_transmission` | One transmission material costs a 124 MB screen-size target at 1080p. | Measured |
| Export lights in Blender's Unitless mode, and lint the Standard range | The default Standard mode exported a 1000 W point light as 54,351 and a strength 3 sun as 2,049. Unitless gave 79.58 and 3. The lint fails a sun over 50 and a point or spot light over 100. That catches Standard-mode lights from 1.84 W up and passes Unitless lights up to 1,257 W. A dimmer Standard-mode light passes the lint and is left to the owner's eye in the local museum. | Measured (Blender 5.3.1) |
| The exhibit owns its furniture, and a slot has no kind | A Blender-made building then supplies architecture only, and changing a piece's kind never needs a new wall opening. | Design choice, checked by a stub-building test in PR5 |
| The engine owns the environment map and the museum's light | three.js reads the environment from the scene passed to `render`, so a building that returns an `Object3D` cannot supply it. A later baked building would use unlit materials, so this light would not add to its bake. | Verified (three.js source). The baked building is inferred. |
| A diorama sits in a case with an opaque back, about 3 m wide | A free-standing glass case shows the bare back of a set that was modelled for one side. | Measured on still images. Whether it feels right while walking is the owner's call. |
| Load by bay order under a GPU byte budget | A radius spans several 9 m bays, and pieces differ in weight. | Inferred. The budgets are guesses until PR5 tests them on phones and PR6 locks them. |
| Unbaked light and a code-made environment map for the generated building | Lightmaps need a mesh and a bake for every layout change. They arrive with the Blender building. | Inferred |
| No shadow maps in version 1 | Pieces can carry baked light. Shadow maps across several scenes need an update per scene. | Verified (the shadow trap) |
| Khronos PBR Neutral tone mapping | It matched Blender within 2 of 255 in the asset lab. AgX, Blender's default, differed by up to 23. | Measured once. A verifier could not reproduce it, so the owner approves each piece by eye in the local museum. |
| KTX2 textures, with `'unsafe-eval'` in the content security policy | KTX2 uses a quarter of the GPU memory of WebP (5.6 MB against 22.4 MB per 2048 texture). The stock transcoder needs `'unsafe-eval'`, and without it a load hangs. | Measured |
| A locked mouse on a desktop, started by the first click on the view, with no start screen | The owner asked for controls like a first-person game. A browser locks the mouse only after a click or a key press, so no page can start locked. The view already works before that click. Nothing in the museum is aimed at, so there is no crosshair. | Verified (the gesture rule). Measured in a test page with no 3D scene, where the reducer and the lock module passed every check with a fake lock in four headless engines, and with a real lock in headless Firefox. No run held a lock in WebKit, the engine of Safari. |
| A drag turns the view whenever the mouse is not locked, and phones keep tap-to-go with no joystick | Safari on iPhone and iPad has no mouse lock, and any browser can refuse or end one. The view must therefore work without it, and phones need the drag code anyway. | Verified (the missing lock). Measured (two headless engines refused every real lock, and the view stayed usable). |
| Hold C to free the mouse, and walking stops too | After a hold of Alt, Control, or Shift, Firefox does not lock the mouse again unless the visitor clicked or pressed a normal key in the last 5 seconds. C works there for a short hold, and for 6 seconds when the key repeats. The owner asked for a locked camera, so the whole pose stands still. | Measured (headless Firefox and Chromium, with synthetic keys) |
| A refused lock gets one retry by timer after Chromium's wait, and otherwise shows "Click to look around" | Chromium refuses a new lock for 1.25 seconds after Esc, even on a click. Without a retry, a visitor who pressed Resume at once was refused, and refused again on a quick click. One request by timer after the wait was granted there with no new click. Firefox refuses a new lock after 5 seconds without a click or a key, and there the line and one click are the way back. | Measured, 10 of 10 runs each. In new headless Chromium with a protocol Esc key, Resume 200 ms after the loss was refused, and the one timer request was granted with no new click. In headless Firefox, Resume was granted at once and no timer request was made. A timer request from a page behind another page was refused in both. Not run in Safari, and not with a real Esc key in a browser window. |
| The hold is a flag on `walking` and `travelling`, not a mode of its own, and C counts from the first lock on | With a separate mode, a click on Next took the mouse back while C was still held. When C counted only under a confirmed lock, a quick second press was lost and the cursor hid while C was down. | Measured (both faults and both fixes, in headless Chromium, WebKit, and Firefox) |
| Inspect frees the mouse | The drag, the placard, and Close need a cursor, and a link to `?view=inspect` arrives with no click. | Inferred. The return pose after Esc is measured in the test page. In headless Firefox, Esc brings the lock back after a short look, and after more than 5 seconds without a click or a normal key it takes one extra click (measured). Close and Back were not run. |
| Left and Right turn the view | A visitor with only a keyboard could not turn otherwise. Windows and Linux also mute a touchpad for a moment after a key press, so many laptops cannot walk and look at once. | Verified (the touchpads). The rest is inferred. |
| A grey box in each bay with no piece, drawn from code | A slot's footprint is solid even when the bay is empty, so an empty bay would be an invisible wall. A fixture cannot fill it on production, because `museum publish` refuses the fixture key. | Design choice. The owner asked for boxes until the models exist. |
| Ten numbered cubes, made in Blender by a script, stand in for the pieces | The owner asked for them. A file that Blender exported tests the export guide and the real-content path, which the generated fixtures do not. The fixtures stay for tests, because a cube covers neither a diorama nor a limit. | Owner request. |
| 2D collision of a circle against wall segments | It had 0 escapes in 2,000,000 random steps and costs about 5 microseconds per step. Rapier adds 829 kB gzip or more. | Measured |
| A ring building with bays on the outside | At most 4 of 10 pieces are ever in line of sight. A row of rooms or a rotunda reaches 10. | Measured as geometry, not as rendering cost |
| Prerendered pages with real 404s, no single-page fallback | A single-page fallback returned `index.html` with status 200 for a missing ciphertext path. | Measured |
| The `?perf=1` lap ships in every build and loads on demand | Phones then measure real pieces on locked production with the code that ships. The lap exposes no hook. | Inferred |
| No rate-limit binding. One free WAF rule on `/api/` at launch. | A limit cannot detect theft, and a tight one blocks visitors behind a shared address. The WAF rule slows one address that hammers the Worker. It does not protect the 100,000-a-day free quota, so a flood ends in Error 1027 until the next day or until Workers Paid. | Verified (arithmetic on the documented limits) |
| Owner-supplied poster images | The artist chooses the render that represents the piece. | Design choice |
| Animation is cut | The request did not ask for it, and the real models do not exist yet. `museum measure` reports the clips of each finished model, and the owner decides then. | Design choice |
| `cf` CLI 1.4 and Vite plugin 2 | Plugin 2 is the current stable line and ignores Wrangler config. The fallback is plugin 1 with Wrangler 4, which still receives patches. | Verified. Both tools were under three weeks old on 2026-12-27. |

## Test strategy

Unit tests run in Vitest under Node.
Most logic is in pure modules: the container, the plan, collision, the walk step, the streaming rule, both state machines, and the router.
The Worker routes run in `@cloudflare/vitest-plugin` against a simulated bucket.

Live tests run in Playwright against the built site, in Chromium, WebKit, and Firefox, inside one pinned container image.
The test setup generates fixtures, runs the real `museum stage`, builds, and serves the result.
Every run therefore crosses staging, bucket, Worker, decrypt, and render.
Tests read state through a `window.__museum` hook that exists only in `--mode e2e` builds.
The mouse lock is tested through a fake one, a short script that Playwright injects and no build contains.
A fake cannot show what a browser allows, so the owner tries the real lock by hand in Chrome, Safari, and Firefox in PR4, and again in PR9.
PR4 also measures whether headless Firefox holds a real lock in the pinned container, and adds one real-lock check there if it does.
A separate CI job audits the production build: no test hook, no source map, no response that starts with `glTF`, and no `observe` event.

Every pull request in the owner's repo gets a Preview.
A Preview is a production-mode build of the fixture world, with its blobs in `museum-fixtures`.
Phones need a Preview, because `crypto.subtle` exists only on HTTPS or localhost.
Real pieces are seen on a phone only on production, which is locked until launch.

Performance has two kinds of check.
CI asserts counts and never times: draw calls, resident GPU bytes, leaked GPU objects, idle frames, requests, and bundle bytes.
Timings come from `pnpm perf:local` on the development Mac's GPU, and from the `?perf=1` lap on real phones.
Headless Chromium on this Mac used the real GPU through ANGLE Metal without opening a window (measured).
Linux CI renders in software, so a frame time from CI measures the rasteriser and is never a gate.

Tests need no credentials and no artwork.
Fixture models and posters are generated by code, encrypted with the public fixture key, and stored in a simulated bucket.
Tests point `CONTENT_DIR` at the fixtures, so `content/` may be empty.

## Risks and what is unproven

- The real models do not exist yet.
  Every number in `LIMITS` may move until PR6, and nobody knows when the first model arrives.
  Only PR6 and PR9 wait for it.
- Procedural materials, World or HDRI lighting, fog, hair, area lights, and glass do not survive export or staging (verified on Blender 5.3.1).
  Building the pieces inside these rules may be the largest task in the project, and only the owner can do it.
  The export guide lands in PR1, before the first model.
- Staging never simplifies geometry.
  A piece over the triangle or draw-call limit goes back to the owner to decimate or join.
- A backdrop modelled as a closed dome hides the scene from outside.
  The export guide says to leave the viewing side open, and the owner checks each piece in the local museum.
- Nothing ran on a real phone.
  Memory, heat, context loss, and tap thresholds are unknown until PR3, PR4, PR5, and PR6.
- Firefox ran only the mouse lock prototypes.
  Playwright's Firefox starts on this Mac only when `CFFIXED_USER_HOME` points at a folder that it can write to (measured).
- No run held a real mouse lock in Safari, and no run pressed the real Esc key in a browser window.
  A protocol key press does end a lock in headless Chromium, but two test browsers crashed in runs that used it, so no test uses it (measured).
  The owner's hand check in PR4 is the first real test.
- One bug report says that Safari refuses a new lock for about a second after the page releases one (verified that the report exists).
  A short hold of C would then need one extra click.
- Browsers do not agree on the unit of mouse movement (verified), so look speed may differ between them.
- Firefox has an open report of sudden jumps in mouse movement (verified that the report exists).
  Nobody measured one here, and the design puts no limit on a single movement.
- On Linux, the usual touchpad driver ignores the touchpad while C is held, unless the finger was already moving (verified in its source code).
  The freed cursor then stands still, so every button on the view also has a key.
  Nobody has tried this on Windows.
- The retry after Chromium's wait was granted in headless Chromium after a protocol Esc key.
  Nobody has tried it after a real Esc key in a Chrome window, and the owner's hand check in PR4 covers it.
- A visitor with a mouse and no keyboard can look, jump, and pick a piece, but cannot walk freely.
  After a click on the view, such a visitor cannot press Esc to get the mouse back.
- The plain three.js engine, the hand-written walk controls, and ten exhibits at once are unproven.
  The prototypes drew at most two boxes.
- KTX2 quality on real artwork is unknown, and the `ktx` binary needs a manual install on the owner's Mac and in CI.
- Real R2 throughput, Worker CPU on the free plan, browser caching of large blobs, and `404-page` behaviour on a deployed Worker are unmeasured until PR3.
- The Preview bindings, the Access lock, and the lifecycle rule on `museum-fixtures` come from Cloudflare's docs.
  Nobody has set them up for this project.
- The Access lock is all that hides production between PR6 and launch.
  A check before each production deploy asserts it (PR3), but a wrong dashboard setting between two deploys would expose two real pieces.
- The repo is public.
  Posters, text, and hashes are published by the push that adds them, and git history keeps them.
- The `cf` toolchain is new, and Cloudflare's docs are inconsistent about it.
- The Blender-to-browser colour match rests on one unreproduced measurement.
- The building seam is proven by a stub only, until a Blender-made building exists.
  That building would be published like a piece, as an encrypted blob with its own manifest entry, and that path is not designed.
- A leak of the master key means publishing all ten pieces again under `MASTER_KEY_V2`, from the exported files that the owner kept.
- No visitor other than the owner has tried the controls.
  Walking speed, turning speed, look speed, and field of view are guesses.
- Protection is deterrence.
  A short script written for this site still gets the display file.
