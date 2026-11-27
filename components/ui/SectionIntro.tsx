import type { ReactNode } from "react";
import { Button } from "./Button";
import { SectionHeading } from "./SectionHeading";
import { InView } from "@/components/motion/Reveal";

/* A section heading with an optional "View all" style link on the right. */
export function SectionIntro({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  action?: { label: string; href: string };
}) {
  return (
    <div className="mb-14 flex flex-col gap-8 lg:mb-20 lg:flex-row lg:items-end lg:justify-between">
      <SectionHeading eyebrow={eyebrow} title={title}>
        {children}
      </SectionHeading>
      {action && (
        <InView className="rv-fade shrink-0 self-start lg:self-end" style={{ "--d": "450ms" } as React.CSSProperties}>
          <Button href={action.href} variant="ghost">
            {action.label} <span className="nudge">→</span>
          </Button>
        </InView>
      )}
    </div>
  );
}
