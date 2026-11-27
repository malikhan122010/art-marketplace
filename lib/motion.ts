/*
  Should we skip movement for this visitor?
  Normally: yes if their device asks for reduced motion.

  Development only: adding ?force-motion to the address (remembered for the
  browser tab) previews animations even when this computer has reduced
  motion switched on. The switch is never included in the live site.
*/
/** Motion preview/debug tools: on in development, or in a local test build made
    with NEXT_PUBLIC_MOTION_PREVIEW=1. Never on for the real site. */
export const MOTION_TOOLS = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_MOTION_PREVIEW === "1";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.hasAttribute("data-force-motion")) return false;
  if (MOTION_TOOLS) {
    try {
      if (sessionStorage.getItem("force-motion")) return false;
    } catch {}
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Inline script (development only) that turns the preview switch on before first paint. */
export const FORCE_MOTION_SCRIPT = `try{if(location.search.indexOf("force-motion")>-1)sessionStorage.setItem("force-motion","1");if(sessionStorage.getItem("force-motion"))document.documentElement.setAttribute("data-force-motion","")}catch(e){}`;
