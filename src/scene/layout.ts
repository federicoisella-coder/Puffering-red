// Module "scene": picks the portrait or landscape scene and an integer zoom, so pixels stay sharp (R-001).
// Logical sizes are those of the cleaned backgrounds in public/grafica (scene-portrait.png, scene-landscape.png).
export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export interface SceneLayout {
  readonly variant: "portrait" | "landscape";
  readonly width: number;
  readonly height: number;
  readonly scale: number;
}

const SCENES = {
  portrait: { width: 206, height: 360 },
  landscape: { width: 352, height: 196 },
} as const;

export function chooseScene(viewport: Viewport): SceneLayout {
  const variant = viewport.height >= viewport.width ? "portrait" : "landscape";
  const { width, height } = SCENES[variant];
  const scale = Math.max(1, Math.floor(Math.min(viewport.width / width, viewport.height / height)));
  return { variant, width, height, scale };
}
