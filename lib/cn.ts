import { clsx, type ClassValue } from "clsx";

/** Joins class names, skipping empty/false ones: cn("a", cond && "b") */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
