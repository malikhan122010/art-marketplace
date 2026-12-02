import { commissionOn, formatRate } from "@/lib/commission";
import { formatPKR } from "@/lib/money";

/*
  SELL YOUR ARTWORK — page copy (BLUEPRINT §4, D24–D27).
  Anything mentioning the commission is built from the rate passed in, so a
  change in platform settings updates every sentence automatically.
*/

export const sellBenefits = [
  {
    icon: "frame",
    title: "Shown like a gallery, not a shop",
    text: "Large images, never cropped, on calm mats, in a studio themed for your art form. Your work looks the way it does on a wall.",
  },
  {
    icon: "map",
    title: "Collectors across Pakistan",
    text: "Reach buyers from Karachi to Gilgit who are looking for original, handmade work, not mass-produced decor.",
  },
  {
    icon: "wallet",
    title: "Cash on Delivery and online payment",
    text: "Buyers can pay the way they trust most. That means more orders, especially from first-time art buyers.",
  },
  {
    icon: "store",
    title: "Your own shop and profile",
    text: "A page for your story, your city and all your pieces, ready to share on Instagram, WhatsApp and anywhere else.",
  },
  {
    icon: "brush",
    title: "Commissions and custom orders",
    text: "Turn on custom orders and let buyers ask for a portrait, a name in truck-art lettering, or a piece in their size.",
  },
  {
    icon: "check",
    title: "You stay in control",
    text: "You set your prices, your quantities and your dispatch times, and you ship directly to your buyer.",
  },
] as const;

export const sellSteps = [
  {
    icon: "register",
    title: "Register",
    text: "Create your artist account and tell us about your practice. It takes about ten minutes.",
  },
  {
    icon: "verify",
    title: "Verification",
    text: "Our team reviews your portfolio and identity, usually within a few working days.",
  },
  {
    icon: "upload",
    title: "Upload your artwork",
    text: "Add photos, size, materials, price and stock. Every listing gets a quick quality check.",
  },
  {
    icon: "orders",
    title: "Receive orders",
    text: "When a piece sells, you're notified, pack it carefully and ship it to the buyer.",
  },
] as const;

export const sellChecks = [
  {
    icon: "portfolio",
    title: "A real portfolio",
    text: "We look at a body of your work, your process photos or sketches, and where you've shown or sold before.",
  },
  {
    icon: "original",
    title: "Original work only",
    text: "Pieces must be made by you. Prints are welcome when they're clearly labelled and come from your own originals.",
  },
  {
    icon: "id",
    title: "Who you are",
    text: "A simple identity check keeps buyers safe and protects genuine artists from copycats. Your details are never shown publicly.",
  },
] as const;

export function sellCodSteps(rate: number) {
  return [
    {
      title: "Buyer orders with Cash on Delivery",
      text: "You get the order with the buyer's address and confirmed phone number.",
    },
    {
      title: "You pack and ship",
      text: "Send it with your preferred courier and add the tracking number to the order.",
    },
    {
      title: "The courier collects the cash",
      text: "The buyer pays the courier on delivery, and your courier pays the money to you.",
    },
    {
      title: "Commission is settled afterwards",
      text: `Once the order is marked delivered, the ${formatRate(rate)} commission is recorded in your dashboard and paid to us through a simple settlement.`,
    },
  ];
}

export function sellFaqs(rate: number, boost?: { price: number; days: number }) {
  const pct = formatRate(rate);
  const example = formatPKR(commissionOn(10000, rate));
  return [
    {
      q: "How much does it cost to sell here?",
      a: `Joining is free, and there are no monthly or listing fees. We take ${pct} only when a piece sells: on a Rs 10,000 sale that's ${example}. Shipping charges are separate and go to you.`,
    },
    {
      q: "Who is the seller, me or the gallery?",
      a: "You are. We're the marketplace that connects you with buyers. You own your work, set your price and ship it directly.",
    },
    {
      q: "How do I get paid?",
      a: "For online payments, the money is held safely by the payment provider and paid to you after dispatch, minus the commission. For Cash on Delivery, the courier collects the cash and pays it to you, and the commission is settled afterwards.",
    },
    {
      q: "What can I sell?",
      a: "Original paintings, sketches, manga and anime art, truck art, sculpture and handmade crafts (woodwork, pottery, embroidery, resin, paper craft and more), plus clearly labelled prints of your own work.",
    },
    {
      q: "Who handles shipping and packaging?",
      a: "You do, with the courier you prefer. You set the shipping fee and dispatch time for each piece, so buyers know what to expect.",
    },
    {
      q: "Can I take custom orders?",
      a: "Yes. Switch on custom orders in your profile, set your usual turnaround time, and buyers can send you requests.",
    },
    ...(boost
      ? [
          {
            q: "Can I pay to show my work first?",
            a: `Yes, with a boost (optional). For ${formatPKR(boost.price)}, one piece shows first in its category and on Explore for ${boost.days} days, with a small "Promoted" tag so buyers know it's a paid spot. Pay on Easypaisa from your dashboard and it starts once we've confirmed the payment.`,
          },
        ]
      : []),
    {
      q: "How long does verification take?",
      a: "Usually a few working days. If we need anything else, we'll get in touch with you directly.",
    },
  ];
}
