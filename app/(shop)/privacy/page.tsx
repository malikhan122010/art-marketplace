import type { Metadata } from "next";
import { LegalPage, Points } from "@/components/legal/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: `What ${site.name} stores about you, why, who can see it, and how to ask for it to be deleted.`,
};

/* PRIVACY (Stage 13a, draft per D54). Mirrors what the database actually stores and who can read it (RLS). */
export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy"
      summary={<p>We collect only what we need to run the gallery and deliver your art. We don&rsquo;t sell your data, and we don&rsquo;t use advertising or tracking cookies.</p>}
      related={[{ href: "/terms", label: "Terms of use" }]}
      sections={[
        {
          id: "what",
          heading: "What we store",
          body: (
            <Points
              items={[
                <><strong>Your account:</strong> name, email, and the mobile number you add. If you sign in with Google, we receive your name and email from Google.</>,
                <><strong>Orders:</strong> what you bought, prices, delivery name, phone and address, and the order timeline.</>,
                <><strong>Saved addresses and wishlist</strong>, if you use them.</>,
                <><strong>Confirmed phone numbers:</strong> numbers you confirmed with a code. The codes themselves are stored only in scrambled form and expire after 10 minutes.</>,
                <><strong>Custom requests and problem reports:</strong> your messages and photos.</>,
                <><strong>Reviews</strong> you write, shown with your first name, initial and city.</>,
                <><strong>Refused Cash on Delivery parcels</strong> linked to a phone number, to protect artists from misuse.</>,
              ]}
            />
          ),
        },
        {
          id: "artists",
          heading: "Extra for artists",
          body: (
            <Points
              items={[
                "Shop details, portfolio photos, and listings you publish.",
                "Identity check: CNIC photos and a selfie or short video. These are kept in a private area only our admins can open, and deleted 30 days after we decide on your application.",
                "Commission statements and payment references you enter.",
              ]}
            />
          ),
        },
        {
          id: "who-sees",
          heading: "Who can see what",
          body: (
            <Points
              items={[
                "Your public profile is only what you publish: for artists, the shop; for buyers, reviews (first name, initial, city).",
                "When you order, that artist sees your delivery name, phone, address and order notes, so they can ship.",
                "Custom request and problem report photos and messages are seen only by you, the artist involved, and our team.",
                "Our admin team can see orders and accounts to run the gallery, check listings and settle disputes. Admin actions are logged.",
                "Couriers receive the delivery details the artist gives them.",
              ]}
            />
          ),
        },
        {
          id: "where",
          heading: "Where it's kept",
          body: (
            <p>
              Data is stored with Supabase, our database and file storage provider, in a data centre in Mumbai, India.
              Access is protected by database rules that check who is asking on every request. Card and wallet details for
              online payments are handled by the payment company and never stored by us.
            </p>
          ),
        },
        {
          id: "cookies",
          heading: "Cookies",
          body: (
            <p>
              We use only the cookies needed to keep you logged in. Your bag and wishlist are also remembered in your
              browser. We don&rsquo;t use advertising, analytics or tracking cookies.
            </p>
          ),
        },
        {
          id: "for-you",
          heading: "Showing more of what you like",
          body: (
            <p>
              Your browser remembers which kinds of art you look at, save or add to your bag (for example &ldquo;sculpture&rdquo;),
              so Explore can show those first. This stays on your own device: it is never sent to us and we can&rsquo;t see it.
              Press &ldquo;Reset&rdquo; on Explore, or clear your browser&rsquo;s site data, to forget it.
            </p>
          ),
        },
        {
          id: "messages",
          heading: "Messages we send",
          body: (
            <p>
              Emails about your account (confirming your email, password resets) and text messages with phone codes. We
              don&rsquo;t send marketing without asking first.
            </p>
          ),
        },
        {
          id: "rights",
          heading: "Your choices",
          body: (
            <Points
              items={[
                "See and change your details in Your account.",
                `Ask for a copy of your data, or for your account to be deleted, by writing to ${site.contact.email}.`,
                "Some records (orders and payments) are kept as long as the law requires, even after an account is closed.",
              ]}
            />
          ),
        },
      ]}
    />
  );
}
