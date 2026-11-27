import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion/Reveal";
import { StudioMark, StudioPreview, studioTexture } from "@/components/studio/StudioPreview";
import type { Artwork, Category } from "@/lib/types";
import { cn } from "@/lib/cn";

/*
  3 · EXPLORE CATEGORIES
  Each tile is a small preview of that category's studio: its own palette and
  texture (styles/studios.css). The full studio transition comes in Stage 4.
*/

export function CategoryTiles({ categories }: { categories: (Category & { cover: Artwork; count: number })[] }) {
  return (
    <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" gap={0.08}>
      {categories.map((c) => (
        <StaggerItem key={c.slug}>
          <Link
            href={`/category/${c.slug}`}
            data-studio={c.studio}
            className={cn(
              "group flex h-full flex-col rounded-[2px] bg-studio-bg p-6 text-studio-ink transition-[box-shadow,transform] duration-500 ease-gallery hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgb(22_19_15/0.45)] motion-reduce:hover:translate-y-0 lg:p-8",
              studioTexture[c.studio],
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-[1.875rem] leading-[1.05] tracking-[-0.02em]">{c.name}</h3>
                <p className="mt-2 text-[0.9375rem] leading-snug text-studio-muted">{c.blurb}</p>
              </div>
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-current/20 transition-colors duration-500 group-hover:border-transparent group-hover:bg-studio-accent group-hover:text-white">
                <ArrowUpRight size={18} strokeWidth={1.7} />
              </span>
            </div>
            <div className="mt-8">
              <StudioPreview studio={c.studio} artwork={c.cover} />
            </div>
            <p className="mt-auto flex items-center gap-3 pt-5 text-sm font-semibold whitespace-nowrap text-studio-muted">
              <StudioMark studio={c.studio} />
              Enter the studio
            </p>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
