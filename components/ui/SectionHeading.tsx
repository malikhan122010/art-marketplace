import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { InView } from "@/components/motion/Reveal";
import { Words } from "@/components/motion/Words";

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
    // Enters in three beats as it scrolls into view: label, title, text
    <InView
      as="header"
      className={cn(
        "flex max-w-3xl flex-col gap-5",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      {eyebrow && <p className="rv text-eyebrow text-current/60">{eyebrow}</p>}
      {typeof title === "string" ? (
        <h2 aria-label={title} className="rv-words text-display-lg text-balance" style={{ "--d": "90ms" } as React.CSSProperties}>
          <Words text={title} />
        </h2>
      ) : (
        <h2 className="rv text-display-lg text-balance" style={{ "--d": "90ms" } as React.CSSProperties}>
          {title}
        </h2>
      )}
      {children && (
        <div className="rv text-lead text-current/70 text-pretty" style={{ "--d": "320ms" } as React.CSSProperties}>
          {children}
        </div>
      )}
    </InView>
  );
}
