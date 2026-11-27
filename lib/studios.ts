import type { CategorySlug } from "@/lib/types";

/** Which surface classes each studio uses (styles/textures.css, styles/studio-art.css). */
export const studioTexture: Record<CategorySlug, string> = {
  paintings: "texture-paint bg-studio-art",
  sketches: "texture-paper",
  woodwork: "texture-wood",
  manga: "texture-halftone",
  sculpture: "texture-stone",
  crafts: "texture-truckart bg-studio-art",
};

export function isStudio(value: string | undefined): value is CategorySlug {
  return !!value && value in studioTexture;
}
