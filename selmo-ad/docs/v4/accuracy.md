# Selmo ad v4: product-accuracy checks

Checked on 18 Dec 2026 against Selmo's own website (useselmo.com: the home page, its interface demos,
the product screenshot `/landing/invoice-picker.png`, and all 41 blog and comparison pages in the sitemap).
Each decision says what the film shows, and what it leaves out because Selmo's own material doesn't confirm it.

## 1. .com.ng domain registration and connection: confirmed

- Home page: "When you open your store, type the .com.ng name you want and Selmo checks it's available and
  registers it for you, at no extra cost. It's yours to keep, for as long as your store is open."
- Home page interface card: `fabwears` `.com.ng` → "Registered & connected, free".
- FAQ: "Type the .com.ng name you want and we register it for you automatically, included in your fee."
- Blog (custom domain): "Connected to your store automatically, no technical setup."
- Pricing: "₦10,000/month, includes a free .com.ng domain." A .com can also be bought, at its own cost.

**Film:** Nkem types `nkemstudio` next to `.com.ng`, and the card answers "Registered & connected". The word
"free" stays out of the film, because the site marks the domain offer as "Limited offer".

## 2. Logistics partners, local and international: partly confirmed

- Home page: "We're integrated with your favourite logistics partners. Local and international, we've got a
  delivery partner for it — no account to open, no rate to negotiate."
- "A customer pays on your store, you pack the order, then tap Send out on your dashboard. One of our
  delivery partners comes straight to your store or your house to pick it up."
- Partners on the home page: GIG Logistics, Fez Delivery, AAJ Logistics, Terminal Africa, UPS.
- The invoice tool has a "Shipping outside Nigeria?" option and an "Arrange delivery through Selmo" box.
- **Not stated anywhere:** which partner handles local and which handles international delivery, or
  whether the merchant chooses the partner. The wording ("One of our delivery partners") says Selmo assigns it.

**Film:** Nkem taps "Send out" on order #2048. The button shows a check, and the card says "A delivery partner
is coming to pick it up", which is the site's own wording. The film invents no status such as "Pickup booked" or
"Paid". The five partners' logos follow, in white tiles as the home page shows them. A route map then shows a rider going from Nkem
Studio to Lekki, with the motorbike sound timed to that route. A second arc leaves Nigeria with no city or
partner attached to it. The film doesn't link any partner to local or international delivery, and it shows no
partner-picker.

## 3. Stock drops after a paid order: confirmed

- Comparison page (vs Selar): Selar has "no stock count that updates itself across every channel you sell on".
  The page contrasts this with Selmo.
- FAQ (POS): "Recording a sale on Selmo's POS updates the exact same stock and sales numbers as your online orders."
- Comparison page (vs Bumpa): "A sale made at a stall on Saturday updates the same inventory a customer sees online."
- FAQ (inventory): "Selmo's inventory page lists every product with its current stock, how many units sold and
  how much revenue each brought in over a date range you choose ... plus a log of every individual sale."

**Film:** after Tobi's paid order, the Black Èkó Tote goes from 6 left to 5 left. The inventory scene shows
only what the inventory page is described as having: stock left, units sold, revenue, a date-range switch,
"Most bought" and a sale log. The log has one online-store sale and one sale recorded on Selmo's POS, which
the FAQ describes. The film shows no "Sold out" label and no "in person" channel.

## 4. Customer-side payment experience: partly confirmed

- Amaka "sends a real payment link" or, if direct transfers are on, the store's dedicated account number.
- The customer "taps the button, pays by card, transfer, or USSD, and you get notified the moment it's
  confirmed, because the confirmation comes straight from Paystack".
- Selmo's own checkout card reads "Secure checkout · Powered by Paystack".
- **Not published:** the screen the customer sees after paying.

**Film:** the customer gets the payment link card ("Secure checkout · Powered by Paystack") with card,
transfer and USSD. Payment success is shown only where Selmo documents it: the merchant's order alert
("New order 🎉 ₦34,500 · 1× Èkó Tote · Tobi A.") and the wallet. The film shows no customer receipt
screen and no account number.

**To confirm:** Selmo's site shows this alert in two forms: as "WhatsApp · now" cards (the "WhatsApp order
alerts" feature: "you get a WhatsApp message with what they bought") and as a "Selmo · now" card. The film
uses the "Selmo · now" form, on the lock screen at 7:00 AM and over the checkout. If merchants only get it on
WhatsApp, the label can be switched to "WhatsApp" in one line.

## 5. Invoice and payment-link workflow: confirmed, from a real product screenshot

- "Open that same conversation in your Selmo inbox and type / , or just tap the invoice icon — search your
  catalog, add what they're buying, and tack on delivery if they want it. Selmo works out the total, your
  fees included, and sends one real link back into that same chat for them to pay however suits: card,
  transfer, or your own account number."
- The product screenshot shows these elements in order:
  - "Create an invoice" and a search box;
  - the product with "₦35,000.00 · 12 left" and a "1 added" tag;
  - the quantity row;
  - the customer's name, an optional phone number and "Customer location: Nigeria";
  - "Shipping outside Nigeria?" and "Arrange delivery through Selmo";
  - Subtotal ₦35,000.00, Transaction fee ₦1,500.00, Customer pays ₦36,500.00;
  - "Send invoice — ₦36,500.00".

**Film:** the invoice follows that screen exactly, for one Tan Èkó Tote at its list price of ₦35,000. The
totals are the screenshot's own (₦1,500 fee, ₦36,500 total), and delivery is not ticked, as in the
screenshot. **Please confirm the fee is right for a ₦35,000 item.**

## 6. Partner logos

The delivery scene shows the five courier logos exactly as useselmo.com shows them, at Selmo's request: GIG
Logistics, Fez Delivery, AAJ Logistics, Terminal Africa and UPS, in that order, each in a white tile. The files are
the site's own (`/couriers/gig.png`, `fez.svg`, `aaj.png`, `terminal.svg`, `ups.svg`), unaltered, in
`film/assets/partners/`. **Check that Selmo's agreements allow these logos in paid ads, not only on the website.**
This matters most for UPS, a global brand that guards its shield closely. If any partner doesn't allow it, delete its
file from the list in `film/index.html` and re-render.

No other third-party logos appear: WhatsApp, Instagram and Paystack are named in text only. Chat screens are
drawn in Selmo's style, not copied from those apps.

## Licences

- **Narration:** ElevenLabs on a paid plan (commercial licence).
- **Sound effects:** twelve real-world sounds were generated with ElevenLabs Sound Effects (eleven_text_to_sound_v3)
  on the account's paid Starter plan: room tone, the city at night, a phone buzz, typing, the boutique, a tote,
  packing tape, a label, morning birds and a motorbike. Paid plans include commercial use; standalone resale of
  sound files is excluded. `film/audio/foley/sources.json` records each prompt and generation ID. Interface and
  brand sounds (Amaka's motif, the Selmo sign-off) are synthesized in `film/audio`.
- **Music:** the score is original and synthesized in `film/audio`. ElevenLabs Music is not used: the Eleven
  Music v1 terms list advertising and paid or sponsored content as excluded on the Starter plan.
  The current rights table could not be read from here.
