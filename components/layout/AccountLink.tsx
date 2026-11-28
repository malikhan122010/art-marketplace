"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { User } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { sessionDisplayName } from "@/lib/session-hint";

/*
  The account icon in the header. Logged-out visitors see the person icon
  (it opens the login page); logged-in visitors see their initial in a
  saffron circle.

  It reads the login cookie directly instead of loading the Supabase library,
  which keeps every page much lighter on phones. It re-checks after each page
  change, so logging in or out updates it. (What you can actually SEE is
  always checked on the server.)
*/
export function AccountLink() {
  const [initial, setInitial] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const name = sessionDisplayName();
    // reading a browser-only value after the page appears (cookies aren't known on the server here)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInitial(name ? name.trim().charAt(0).toUpperCase() || "•" : null);
  }, [pathname]);

  return (
    <TransitionLink
      href={initial ? "/account" : "/login"}
      aria-label={initial ? "Your account" : "Log in"}
      className="icon-lift grid size-10 place-items-center rounded-full text-current/80 transition-colors duration-300 hover:bg-ink/[0.06] hover:text-current"
    >
      {initial ? (
        <span className="grid size-7 place-items-center rounded-full bg-saffron text-[0.8125rem] font-bold text-ink">
          {initial}
        </span>
      ) : (
        <User size={19} strokeWidth={1.6} />
      )}
    </TransitionLink>
  );
}

/** Shown for a moment while the account icon works out the login state. */
export function AccountLinkFallback() {
  return (
    <span aria-hidden className="grid size-10 place-items-center rounded-full text-current/80">
      <User size={19} strokeWidth={1.6} />
    </span>
  );
}
