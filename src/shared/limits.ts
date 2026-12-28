/**
 * Every number here is provisional until PR6 locks it with two real pieces.
 * The owner builds the models to fit these numbers.
 */
export const LIMITS = {
	/** Counted on the ciphertext. Staging refuses a larger file, and so does the reader. */
	maxBlobBytes: 64 * 2 ** 20,
	/** 1 MiB had the lowest memory use and the shortest main-thread blocks of the sizes measured. */
	chunkBytes: 2 ** 20,
	piece: {
		object: { blobBytes: 8 * 2 ** 20, triangles: 250_000, drawCalls: 50, gpuBytes: 40e6, texture: 2048 },
		diorama: { blobBytes: 16 * 2 ** 20, triangles: 400_000, drawCalls: 100, gpuBytes: 80e6, texture: 2048 },
	},
	/** "compact" is a coarse pointer and a short side under 600 CSS px, decided once at boot. */
	tier: {
		compact: { residentGpuBytes: 160e6, pixelRatio: 1.5 },
		full: { residentGpuBytes: 480e6, pixelRatio: 2 },
	},
	load: { fetches: 2, preparing: 1, stallMs: 15_000, prepareMs: 20_000 },
	visitor: {
		radius: 0.35,
		eye: 1.6,
		speed: 2.5,
		/** Half the radius, which let no step escape through a wall in 2,000,000 measured steps. */
		maxSubstep: 0.175,
		/** Radians per pixel of a locked mouse. */
		look: 0.002,
		/** Radians per second for the arrow keys. */
		turn: Math.PI / 2,
	},
	/** A piece is fitted to 98% of its slot, because clipping can cut a face that fits exactly. */
	fitMargin: 0.98,
	initialJsGzipBytes: 300_000,
} as const;
