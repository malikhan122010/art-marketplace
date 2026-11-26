import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  SectionHeading — the consistent opening of every page section:
  small eyebrow label, large display title, optional supporting line.
*/
export function SectionHeading({
  eyebrow,
  title,
  children,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex max-w-3xl flex-col gap-5",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      {eyebrow && <p className="text-eyebrow text-current/60">{eyebrow}</p>}
      <h2 className="text-display-lg text-balance">{title}</h2>
      {children && <div className="text-lead text-current/70 text-pretty">{children}</div>}
    </header>
  );
}
