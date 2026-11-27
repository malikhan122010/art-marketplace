"use client";

import { TransitionLink } from "@/components/motion/TransitionLink";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { ArrowRight, Heart, User, X } from "lucide-react";
import { mainNav, sellLink, transitionFor } from "@/lib/navigation";
import { Logo } from "./Logo";

/*
  Full-screen menu for phones and tablets.
  - Opens with a soft top-to-bottom "wash" reveal (≈0.5s), links stagger in.
  - Escape closes it; keyboard focus stays inside while open, then returns
    to the menu button. The page behind can't scroll while it's open.
*/

const primary = [{ label: "Home", href: "/" }, ...mainNav];
const secondary = [
  { label: "Sculpture & Figures", href: "/category/sculpture" },
  { label: "Handmade Crafts", href: "/category/crafts" },
  { label: "Custom artwork", href: "/custom" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panelRef.current) return;
      // Keep Tab / Shift+Tab cycling inside the menu
      const focusables = panelRef.current.querySelectorAll<HTMLElement>("a[href], button");
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="wash-hunza-dawn texture-grain fixed inset-0 z-50 flex flex-col overflow-y-auto xl:hidden"
          initial={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
          animate={reduce ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)" }}
          exit={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: reduce ? 0.2 : 0.55, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="flex h-18 shrink-0 items-center justify-between px-5 sm:px-8">
            <Logo onClick={onClose} />
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="grid size-10 place-items-center rounded-full transition-colors hover:bg-ink/[0.06]"
            >
              <X size={22} strokeWidth={1.6} />
            </button>
          </div>

          <motion.nav
            aria-label="Main"
            className="flex flex-1 flex-col px-5 pt-6 pb-10 sm:px-8"
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.18 } } }}
          >
            <ul className="flex flex-col">
              {primary.map((item) => (
                <motion.li
                  key={item.href}
                  variants={{
                    hidden: { opacity: 0, y: reduce ? 0 : 18 },
                    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
                  }}
                >
                  <TransitionLink
                    href={item.href}
                    transition={transitionFor(item)}
                    onClick={onClose}
                    className="group flex items-center justify-between border-b border-ink/10 py-3.5 font-display text-[2rem] leading-tight tracking-[-0.02em] sm:text-[2.5rem]"
                  >
                    {item.label}
                    <ArrowRight
                      size={22}
                      strokeWidth={1.5}
                      className="text-ink/30 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink"
                    />
                  </TransitionLink>
                </motion.li>
              ))}
            </ul>

            <motion.div
              className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[0.9375rem] font-semibold text-ink/70"
              variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.5 } } }}
            >
              {secondary.map((item) => (
                <TransitionLink key={item.href} href={item.href} transition={transitionFor(item)} onClick={onClose} className="hover:text-ink">
                  {item.label}
                </TransitionLink>
              ))}
            </motion.div>

            <motion.div
              className="mt-6 flex gap-6 text-[0.9375rem] font-semibold text-ink/70"
              variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.5 } } }}
            >
              <TransitionLink href="/wishlist" onClick={onClose} className="inline-flex items-center gap-2 hover:text-ink">
                <Heart size={17} strokeWidth={1.7} /> Wishlist
              </TransitionLink>
              <TransitionLink href="/account" onClick={onClose} className="inline-flex items-center gap-2 hover:text-ink">
                <User size={17} strokeWidth={1.7} /> Account
              </TransitionLink>
            </motion.div>

            <motion.div
              className="mt-auto pt-10"
              variants={{
                hidden: { opacity: 0, y: reduce ? 0 : 18 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
              }}
            >
              <TransitionLink
                href={sellLink.href}
                onClick={onClose}
                className="flex items-center justify-between rounded-[2px] bg-ink p-6 text-paper"
              >
                <span>
                  <span className="text-eyebrow block text-paper/60">For artists</span>
                  <span className="mt-2 block font-display text-2xl">{sellLink.label}</span>
                </span>
                <span className="grid size-11 place-items-center rounded-full bg-saffron text-ink">
                  <ArrowRight size={20} strokeWidth={1.8} />
                </span>
              </TransitionLink>
            </motion.div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
