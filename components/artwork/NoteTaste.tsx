"use client";

import { useEffect } from "react";
import { noteTaste } from "@/lib/taste";

/* Opening a piece tells this device the visitor likes that kind of art (D77). Renders nothing. */
export function NoteTaste({ category, points = 3 }: { category: string; points?: number }) {
  useEffect(() => {
    noteTaste(category, points);
  }, [category, points]);
  return null;
}
