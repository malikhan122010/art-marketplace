import { TransitionLink } from "@/components/motion/TransitionLink";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  Button — one component for every button and button-style link.
  Pass `href` to make it a link; otherwise it's a <button>.

  Variants:
  - primary : ink-black pill — the main action (Add to Cart, Buy Now)
  - accent  : saffron pill — warm, celebratory (Sell Your Artwork)
  - outline : hairline border — secondary actions
  - ghost   : text with an animated underline — quiet links
*/

type Variant = "primary" | "accent" | "outline" | "ghost";
type Size = "md" | "lg";

const base =
  "group/btn relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans font-semibold " +
  "transition-[background-color,color,border-color,transform,box-shadow] duration-300 ease-gallery " +
  "disabled:pointer-events-none disabled:opacity-40 active:scale-[0.98] motion-reduce:active:scale-100";

const variants: Record<Variant, string> = {
  // primary & accent: a colour fill sweeps in from the left on hover
  primary:
    "fill-sweep overflow-hidden rounded-full bg-ink text-paper [--sweep:var(--color-indigo)] shadow-[0_1px_0_rgb(255_255_255/0.08)_inset,0_8px_20px_-10px_rgb(22_19_15/0.6)]",
  accent:
    "fill-sweep overflow-hidden rounded-full bg-saffron text-ink [--sweep:#f6c06a] shadow-[0_8px_22px_-10px_rgb(233_162_59/0.9)]",
  outline:
    "rounded-full border border-current/25 text-current hover:border-current/70 hover:bg-current/[0.04]",
  ghost: "rounded-none px-0! text-current",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-6 text-[0.9375rem]",
  lg: "h-14 px-8 text-base",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

type ButtonProps = CommonProps & Omit<ComponentProps<"button">, "className" | "children"> & { href?: undefined };
type LinkProps = CommonProps & Omit<ComponentProps<typeof TransitionLink>, "className" | "children"> & { href: string };

export function Button(props: ButtonProps | LinkProps) {
  const { variant = "primary", size = "md", className, children, ...rest } = props;
  const classes = cn(base, variants[variant], sizes[size], className);

  const content =
    variant === "ghost" ? (
      <span className="relative">
        {children}
        <span
          aria-hidden
          className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-30 bg-current transition-transform duration-500 ease-gallery group-hover/btn:scale-x-100"
        />
      </span>
    ) : (
      <span className="relative z-[1] inline-flex items-center gap-2">{children}</span>
    );

  if (typeof rest.href === "string") {
    return (
      <TransitionLink className={classes} {...(rest as Omit<LinkProps, keyof CommonProps>)}>
        {content}
      </TransitionLink>
    );
  }
  return (
    <button className={classes} {...(rest as Omit<ButtonProps, keyof CommonProps>)}>
      {content}
    </button>
  );
}
