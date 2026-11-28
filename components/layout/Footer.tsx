import { TransitionLink } from "@/components/motion/TransitionLink";
import { BadgeCheck, Banknote, Truck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { footerNav, transitionFor } from "@/lib/navigation";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

/*
  Footer — a calm, neutral close to every page: promises, link columns,
  and the small print.
*/

const promises = [
  { icon: BadgeCheck, title: "Every artist verified", text: "Each artist and listing is reviewed before it goes live." },
  { icon: Banknote, title: "Cash on Delivery", text: "Pay when your artwork arrives, on eligible pieces." },
  { icon: Truck, title: "Delivered nationwide", text: "Packed by the artist and shipped across Pakistan." },
];

export function Footer() {
  return (
    <footer className="bg-paper-deep">
      <Container>
        <ul className="grid gap-8 border-b border-ink/10 py-14 md:grid-cols-3">
          {promises.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <Icon size={24} strokeWidth={1.4} className="mt-0.5 shrink-0 text-henna" />
              <div>
                <p className="font-display text-xl">{title}</p>
                <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink/65">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="grid gap-12 py-16 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-ink/65">
              A gallery for Pakistan&rsquo;s independent artists and makers. Original work, sold directly by the people
              who made it.
            </p>
          </div>
          {footerNav.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-eyebrow text-ink/60">{col.title}</p>
              <ul className="mt-5 space-y-3">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <TransitionLink href={l.href} transition={transitionFor(l)} className="text-[0.9375rem] text-ink/75 transition-colors hover:text-ink">
                      {l.label}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-ink/10 py-8 text-sm text-ink/60 sm:flex-row sm:justify-between">
          <p>
            © {site.copyrightYear} {site.name}. Made in Pakistan, for Pakistan&rsquo;s artists.
          </p>
          <p>Prices in PKR · Shipping charged separately</p>
        </div>
      </Container>
    </footer>
  );
}
