// Module "photos": plans the publication of the photos (R-006). Originals stay in foto/ in the repo;
// only conversions reach the published site. The conversion itself (sharp, D-008) comes in Phase 1.
export const ORIGINALS_DIR = "foto";

const MAX_SIDE = 1600;

interface PhotoSource {
  readonly photo: string;
  readonly webPhoto: string;
}

interface PhotoJob {
  readonly source: string;
  readonly output: string;
  readonly maxSide: number;
}

interface PhotoPlan {
  readonly jobs: readonly PhotoJob[];
  readonly missing: readonly string[];
}

export function planPhotos(sources: readonly PhotoSource[], available: ReadonlySet<string>): PhotoPlan {
  return {
    jobs: sources.map((s) => ({ source: `${ORIGINALS_DIR}/${s.photo}`, output: s.webPhoto, maxSide: MAX_SIDE })),
    missing: sources.filter((s) => !available.has(s.photo)).map((s) => s.photo),
  };
}
