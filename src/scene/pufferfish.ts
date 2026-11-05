// Module "scene": the pufferfish inflates through the 4 frames of its sprite strip, never going back (R-005).
const PUFF_FRAMES = 4;
const FRAME_MS = 150;

export const PUFF_DURATION_MS = PUFF_FRAMES * FRAME_MS;

export function pufferfishFrame(elapsedMs: number): number {
  return Math.min(PUFF_FRAMES - 1, Math.max(0, Math.floor(elapsedMs / FRAME_MS)));
}
