"use client";

import { useEffect, useState } from "react";
import { User } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { createClient } from "@/lib/supabase/client";

/*
  The account icon in the header. Logged-out visitors see the person icon
  (it opens the login page); logged-in visitors see their initial in a
  saffron circle. It reads the login state in the browser, so every page can
  still be served ready-made. (What you can actually SEE is always checked on
  the server.)
*/
export function AccountLink() {
  const [initial, setInitial] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const show = (
      meta: Record<string, unknown> | undefined,
      email: string | undefined,
    ) => {
      const name =
        (meta?.full_name as string | undefined) ??
        (meta?.name as string | undefined) ??
        email ??
        "";
      setInitial(name ? name.trim().charAt(0).toUpperCase() : "•");
    };
    supabase.auth.getSession().then(({ data }) => {
      if (data.session)
        show(data.session.user.user_metadata, data.session.user.email);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) show(session.user.user_metadata, session.user.email);
      else setInitial(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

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
