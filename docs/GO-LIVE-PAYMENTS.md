# Going live with real payments — your checklist

*Plain-language steps for the owner. Written in Stage 12c (Nov 2026). Requirements change — always confirm the current list with the payment company itself.*

The website is ready for a real payment company: the online-payment step is a "slot" (`lib/payments/`), and only our server can mark something as paid after checking the company's signed message. What's missing is the **business side**, which only you can do.

---

## Part 1 · Register the business (you)

1. **Choose a business form.** For one owner, a **sole proprietorship** is the simplest. A private limited company (registered with **SECP**) costs more but looks more trustworthy to payment companies and banks. Ask an accountant if unsure.
2. **Get an NTN** (National Tax Number) from **FBR** through the IRIS portal, using your CNIC. Register the business name (e.g. "Untitled Gallery").
3. **Open a business bank account** in the business name. Payment companies send your money here.
4. **Prepare these documents** (most companies ask for them):
   - CNIC (front and back)
   - NTN certificate (and SECP incorporation certificate, if a company)
   - Business bank account details / a cheque or bank letter
   - Website address and a short description of what you sell (original art and handmade work, sold by verified artists; you take a commission)
   - Your **policies pages** on the website: refunds/returns (D10), delivery, privacy, terms — we add these in Stage 13
5. **Explain the marketplace model honestly.** Artists are the sellers; you collect online payments and pay artists after deducting commission. Some companies treat marketplaces differently — ask what they need for this.

## Part 2 · Choose and apply to a payment company (you)

Options often used in Pakistan (compare current fees, payout times and marketplace rules):

| Company | Notes to ask about |
|---|---|
| **Safepay** | Developer-friendly online checkout; ask about marketplace use and payout schedule |
| **PayFast (APPS)** | Cards, bank accounts and wallets; ask about required documents and settlement time |
| **JazzCash / Easypaisa merchant** | Wallet payments many buyers already use; usually a separate merchant account each |

Questions to ask each one:
- Fees per payment (percentage + fixed), and any monthly or setup fee
- How fast money reaches your bank account (settlement)
- Refunds: can we refund from their dashboard or by API? How long do they take?
- Do they send **webhooks** (server messages) with a **signature** we can check? *(Required — our site won't accept unsigned "paid" messages.)*
- Test/sandbox account so we can try everything before real money

Approval can take **several weeks**, so start early.

## Part 3 · Connect it (me, with your help)

When a company approves you, they give you **keys** (merchant ID, API key, webhook secret).

1. **Never paste keys into chat.** You put them into the file `.env.local` on this computer yourself (and later into the hosting settings at launch). I'll tell you the exact names to use.
2. You also add `SUPABASE_SECRET_KEY` (Supabase → Project Settings → API Keys → secret key) — the server needs it to confirm payments. Same rule: only in `.env.local`, never in chat, never in a `NEXT_PUBLIC_` setting.
3. I add the company to the payment slot (`lib/payments/`): sending buyers to their secure page, and reading their signed messages at `/api/payments/webhook/<company>`.
4. In the company's dashboard you set the webhook address to `https://<your-site>/api/payments/webhook/<company>` (after the site is online — Stage 13).
5. We test with their **sandbox**, then with **one small real payment** you make yourself, and refund it.
6. Only then we switch `payment_mode` from `test` to `live` (and SMS `sms_mode` to `live` once an SMS company is chosen). In live mode the pretend "Pay (test)" buttons stop working.

## Part 4 · After going live (you, regularly)

- Check the **payment records** (an admin page for them is added when we connect the real company) for anything marked *amount mismatch* or *ignored* (for example a "paid" message that arrived after the 30-minute hold ran out — the buyer was charged but the order had already been cancelled, so refund them from the company's dashboard).
- Refunds for online orders (problem reports, cancellations) are recorded on our site but must also be **sent** from the payment company's dashboard until refunds are automated.
- Pay artists their online earnings (sales minus commission) on a schedule you choose — still to be decided ("payouts").

---

### What's already safe in the code

- Only our server, with the secret key, can mark an order paid; browsers can't.
- Every company message must carry a valid signature, and is recorded once (a repeat changes nothing).
- The amount must match exactly, or nothing is marked paid.
- A failed payment cancels the order and puts the piece back on sale.
