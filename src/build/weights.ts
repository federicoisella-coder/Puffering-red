// Module "build": keeps the published site light, because bandwidth spends the free Netlify credits (R-011, D-005).
import { WEB_PHOTO_DIR } from "../catalog/index.js";

const KB = 1000;
const PHOTO_LIMIT_KB = 300;
const SCENE_LIMIT_KB = 500;

interface PublishedFile {
  readonly path: string;
  readonly bytes: number;
}

export function checkWeights(files: readonly PublishedFile[]): string[] {
  const problems: string[] = [];
  let sceneBytes = 0;
  for (const file of files) {
    if (!file.path.startsWith(`${WEB_PHOTO_DIR}/`)) sceneBytes += file.bytes;
    else if (file.bytes > PHOTO_LIMIT_KB * KB) {
      problems.push(`${file.path}: ${Math.ceil(file.bytes / KB)} KB, il limite per una foto è ${PHOTO_LIMIT_KB} KB`);
    }
  }
  if (sceneBytes > SCENE_LIMIT_KB * KB) {
    problems.push(`scena e codice: ${Math.ceil(sceneBytes / KB)} KB in tutto, il limite è ${SCENE_LIMIT_KB} KB`);
  }
  return problems;
}
