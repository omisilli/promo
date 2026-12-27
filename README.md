# promo

Campaign formats for a store — a wheel, scratch cards, gift boxes,
memory cards, sign-up codes, exit and back-button offers, corner cards, side tabs, a cart
goal bar, a countdown, a top bar, an announcement and an app window with a
QR — with a table of when to show each, the moments to wait for, and rules
for how often. No dependencies.

Thirteen formats: **the wheel**, **the sign-up code**, **the scratch card**,
**gift boxes**, **memory cards**, **the side tab**, **the corner card**, **the cart goal
bar**, **the coupon with products**, **the countdown**, **the
announcement**, **the top bar** and **the app + QR**. Three helpers:
**when** — about to leave, idle, scrolled, a while on the page, the back
button, and who the visitor is — **the tab's title** while the visitor is
away, and **how often** each may show.

```sh
npm install @plusguard/promo
```

```ts
import { openWheel } from "@plusguard/promo";
import "@plusguard/promo/index.css";

openWheel({
    id: "first-visit",
    layout: "side",
    title: "Spin the wheel, win a discount!",
    segments: [
        { id: "p4", label: "4%" },
        { id: "tl350", label: "₺350" },
        { id: "ship", label: "Free\nshipping" },
        // …
    ],
    fields: [
        { name: "name", label: "Full name" },
        { name: "phone", label: "Phone", type: "tel" },
    ],
    consents: [
        { name: "privacy", html: 'I have read the <a href="/privacy">privacy notice</a>.', required: true },
        { name: "news", html: "Send me campaigns by e-mail and SMS." },
    ],
    spin: (values) =>
        fetch("/api/wheel", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json()),
});
```

### Without a build step

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@plusguard/promo@0.10.0/index.css" />
<script type="module">
    import { openWheel, openSignup, openScratch, openPicks, showTab, showCorner, showCartGoal, showCountdown } from "https://cdn.jsdelivr.net/npm/@plusguard/promo@0.10.0/dist/index.js";
    openWheel({ /* … */ });
</script>
```

## Formats and scenarios

A **format** is how a campaign looks: a wheel, a scratch card, a corner
card. A **scenario** is when it shows, and to whom: a first visit, a cart
left behind, a visitor from an ad pressing back. They are apart — the
package draws the formats; when to open one is the site's call. The
example's table pairs them, in Turkish and in English, with a button for
each format that is ready.

| Scenario | When | Formats |
|---|---|---|
| First visit | after a few seconds, or part of the page scrolled | wheel, sign-up code, scratch cards, side tab |
| Returning visitor | has been here, has no code yet | wheel, corner card |
| About to leave | the pointer heads for the browser's top; on a phone, a quick scroll up or leaving the tab | wheel, sign-up code, scratch cards |
| Added to cart | the moment an item goes in; as the cart drawer opens | cart goal bar, coupon + products, corner card |
| Leaving a full cart | about to leave, leaving the cart page, removing an item | coupon + products, side tab, countdown |
| Leaving the checkout | about to leave the payment step — trust over a discount: shipping, returns, safe payment | announcement, corner card |
| Looking for a coupon | a wrong code in the coupon field, or the field opened and left empty | sign-up code, corner card |
| Back button from an ad | after the visitor has touched the page — browsers skip a history entry added without a tap | coupon + products |
| Looking at a product | stays on it, or comes back to it | sign-up code, corner card |
| Adds to favourites | saves an item — "we'll tell you when it goes on sale" | sign-up code |
| Close to a cart threshold | what is left to free shipping or the next discount | cart goal bar, announcement |
| Idle | nothing touched for a while | wheel, corner card |
| Browsing a while | three or four items seen, nothing in the cart | wheel, side tab |
| From a campaign link | arrives with UTM from an ad, an e-mail, a post | wheel, announcement |
| A date range | Black Friday, the end of the year | top bar, countdown, scratch cards, gift boxes, memory cards |
| Device | a sheet on a phone; a QR for the app on a computer | wheel, app + QR |
| Not signed in | a visitor without an account | sign-up code, wheel |
| After an order | the thank-you page: a code for the next order, or bring a friend | sign-up code, scratch cards |

Every scenario needs a limit too: how often in a visit, how many days
after a close, never again after an order.

### Left to the site's server

The package draws the windows and plays the games; what has to be kept
or trusted stays on the site's server, behind `spin`, `submit`,
`scratch`, `open` and `claim`:

- **The prize** — which slice, which card, what is in the box — and
  **one game per visitor**: the browser's memory (`id`) only spares an
  honest visitor a second try.
- **The codes:** single-use codes from a pool, one per e-mail or phone,
  and their limits — the lowest cart, the end date.
- **The consent record:** for each box ticked, the words shown, the time
  and the IP — what KVKK and GDPR ask to be kept. The package sends the
  ticks with the form's values.
- **Who sees what:** the page type, the product, the category, the
  source of the visit. The site picks the moment and the format; the
  helpers under [When](#when) and [How often](#how-often) give it the
  signals.

## The wheel

- **The site decides where it stops.** `spin` gets the form's values and
  answers with the prize: `{ segment, title, text?, code? }`. The wheel
  turns to that segment, then shows the title, the text and the code with
  a Copy button. A wheel that picked in the browser would hand its codes
  to anyone who opens the console — so the server picks, and keeps one
  code per phone or e-mail.
- **One spin.** With an `id`, the result is kept in this browser
  (localStorage, `pg-promo`): opened again, the wheel stands on the prize
  and shows the same code. `forgetPromo(id)` forgets one; `forgetPromo()`
  all of them; `getPromoResult(id)` reads one.
- **Three layouts.** `"side"` — a panel from the left, half the wheel at
  its edge, the form beside it · `"modal"` — in the middle, the wheel
  beside the form · `"sheet"` — from the bottom, the wheel above. On a
  narrow screen (under 40rem) every layout is a sheet.
- **A form the browser checks.** Required fields and the required consent
  are checked before the spin, in the browser's own words. A consent for
  commercial messages stays optional and unticked, as the law wants.
- **A window, the page still.** A `<dialog>`: Escape, the close button or
  a click outside shuts it; the page under it does not scroll, with Lenis
  too (give Lenis `autoToggle: true`). One promo window at a time.
- **Reduced motion:** a short turn, no slide.

### Options

| Option | | Default |
|---|---|---|
| `segments` | the slices, clockwise: `id`, `label` (`"\n"` breaks it), and their own `color` and `ink` | — |
| `spin` | `(values) => result`, or a promise of one — the site's answer | — |
| `id` | remembers the result under this name | none |
| `layout` | `"side"`, `"modal"` or `"sheet"` | `"side"` |
| `title`, `text` | above the form | none |
| `fields` | `name`, `label`, `type` (`text`, `email`, `tel`), `placeholder`, `required` (default true), `pattern`, `autocomplete` | none |
| `consents` | `name`, `html` (the site's text, links in it), `required` (default false) | none |
| `button` | the button's word | `labels.spin` |
| `logo` | an image in the middle of the wheel | none |
| `duration` | how long it turns, in ms | `5000` (`600` reduced) |
| `labels` | the words, for another language — see [Labels](#labels) | English |
| `onResult` | `(result) => …` once it stops | — |
| `onClose` | `(result or null) => …` | — |

`openWheel` returns `{ dialog, close }`. In React, keep it and close it
when the component goes.

The values `spin` gets: each field's `name` with its text, each consent's
`name` with `true` or `false`. If `spin` throws, the form says
`labels.error` and the visitor can try again.

## The sign-up code

An offer, a short form, a code: "10% off your first order — leave your
e-mail". The code shows at once, with a Copy button, and a link under the
form lets the visitor say no.

```ts
import { openSignup } from "@plusguard/promo";

openSignup({
    id: "first-order",
    offer: "10% off",
    title: "On your first order",
    text: "Leave your e-mail and get your code now.",
    image: "/promo/gift.jpg",
    fields: [
        { name: "email", label: "E-mail", type: "email" },
        { name: "phone", label: "Phone (optional)", type: "tel", required: false },
    ],
    consents: [{ name: "privacy", html: 'I have read the <a href="/privacy">privacy notice</a>.', required: true }],
    decline: "No thanks, I don't want a discount",
    submit: (values) =>
        fetch("/api/signup", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json()),
});
```

- **The site makes the code.** `submit` gets the form's values and answers
  `{ title, text?, code? }` — one code per e-mail, kept on its server.
- **Remembered** like the wheel: with an `id`, opened again it shows the
  code it gave.
- **Two layouts.** `"modal"` — in the middle, the picture beside the form
  (without one, a narrow card) · `"sheet"` — from the bottom, the picture a
  band across the top. On a narrow screen, a sheet.
- No `fields`: one e-mail field.

| Option | | Default |
|---|---|---|
| `submit` | `(values) => result`, or a promise of one — the site's answer | — |
| `layout` | `"modal"` or `"sheet"` | `"modal"` |
| `offer` | large, above the title: `"10% off"` | none |
| `image`, `imageAlt` | the picture | none |
| `decline` | the words of the link that closes it | none |
| `id`, `title`, `text`, `fields`, `consents`, `button`, `labels`, `onResult`, `onClose` | as for the wheel | |

## The scratch card

A card to scratch with a finger or the mouse: one tile, or three to match.
Half the foil off, the rest fades by itself. The card comes first — the
fun part — and only a win asks for the visitor's details.

```ts
import { openScratch } from "@plusguard/promo";

openScratch({
    id: "black-friday",
    tiles: 3,
    title: "Three of a kind and the discount is yours",
    fields: [{ name: "email", label: "E-mail", type: "email" }],
    // As the card opens: what is under the foil — a win without its code.
    scratch: () => fetch("/api/scratch", { method: "POST" }).then((r) => r.json()),
    // A win, the form sent: the code.
    claim: (values) =>
        fetch("/api/scratch/claim", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json()),
});
```

- **The order:** the card opens and `scratch` asks the site what is under
  the foil. Scratched, a loss shows its words; a win with `fields` shows
  the prize's words and the form, and the form goes to `claim` for the
  code. With no `fields` and no `consents`, the code comes with `scratch`.
- **The site decides.** `scratch` answers `{ title, text?, reveal, win }`
  for a win to claim — no code, so none is in the page before the form
  is sent; the site keeps the prize it chose (a session, or an id in
  `segment`, which `claim` gets back with the prize). Without a form,
  `{ title, text?, code?, reveal }`. `reveal` is the text under the foil:
  one for every tile, or a list, one each. Three alike is a win: the site
  sends three alike, or three apart for a loss.
- **A canvas foil.** The pointer wipes it; touch too, the page does not
  scroll under the finger. "Reveal it all" opens it from the keyboard, or
  for anyone who would rather not scratch.
- **Remembered** like the others: opened again, the card shows scratched,
  with its code under it — or, closed before the form, with the form
  still waiting. One card a visitor: no second try for a better prize.
- **Two layouts:** `"modal"` and `"sheet"`; on a narrow screen, a sheet.

| Option | | Default |
|---|---|---|
| `scratch` | `() => result`, or a promise of one — what is under the foil | — |
| `claim` | `(values, prize) => result` — a win's code, once the form is sent | the prize |
| `layout` | `"modal"` or `"sheet"` | `"modal"` |
| `tiles` | `1`, or how many to match | `1` |
| `clear` | how much foil comes off before the rest goes, 0–1 | `0.5` |
| `id`, `title`, `text`, `fields`, `consents`, `button`, `labels`, `onResult`, `onClose` | as for the wheel; `button` is the form's | |

## Gift boxes

A few boxes to pick from. The chosen one lifts its lid and shows its
prize; then the others show what they held. Like the scratch card, the
game comes first and only a win asks for the visitor's details.

```ts
import { openGifts } from "@plusguard/promo";

openGifts({
    id: "new-year",
    boxes: 3,
    title: "Your New Year gift is here",
    text: "Pick a box — what is inside is yours.",
    fields: [{ name: "email", label: "E-mail", type: "email" }],
    // As the boxes show: the chosen one's prize first, then the others'.
    open: () => fetch("/api/gifts", { method: "POST" }).then((r) => r.json()),
    claim: (values) =>
        fetch("/api/gifts/claim", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json()),
});
```

- **The site decides**, before a box is picked: `open` answers as the
  scratch card's `scratch` does — `{ title, text?, reveal, win }` for a win
  to claim, `{ title, text?, code?, reveal }` without a form. `reveal` is a
  list: the chosen box's prize first, then the others', so whichever box
  the visitor picks holds the site's prize.
- **The boxes** wobble in turn while they wait; a box is a button, so the
  keyboard picks too. They take `--pg-promo-gift` and
  `--pg-promo-gift-ribbon`.
- **Remembered** like the others: opened again, the boxes are as they were
  left, the picked one open (`picked` in the result).
- **Two layouts:** `"modal"` and `"sheet"`; on a narrow screen, a sheet.

| Option | | Default |
|---|---|---|
| `open` | `() => result`, or a promise of one — what the boxes hold | — |
| `claim` | `(values, prize) => result` — a win's code, once the form is sent | the prize |
| `boxes` | how many | `3` |
| `layout` | `"modal"` or `"sheet"` | `"modal"` |
| `id`, `title`, `text`, `fields`, `consents`, `button`, `labels`, `onResult`, `onClose` | as for the wheel | |

## Memory cards

Cards face down, a pair of each campaign. The visitor turns two at a
time; the pair found is theirs. Like the gift boxes, the game comes first
and only a win asks for the visitor's details.

```ts
import { openMemory } from "@plusguard/promo";

openMemory({
    id: "new-year",
    pairs: 3,
    title: "Find a pair, win!",
    text: "Turn two cards — the pair you find is yours.",
    fields: [{ name: "email", label: "E-mail", type: "email" }],
    // As the cards show: the prize first, then the other campaigns.
    open: () => fetch("/api/memory", { method: "POST" }).then((r) => r.json()),
    claim: (values) =>
        fetch("/api/memory/claim", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json()),
});
```

- **The site decides**, before a card is turned: `open` answers as the
  gift boxes' does — `{ title, text?, reveal, win }` for a win to claim,
  `{ title, text?, code?, reveal }` without a form. `reveal` is a list:
  the prize first, then the other campaigns on the cards (up to
  `pairs - 1`).
- **The cards take their faces as they turn**, so the first pair found is
  always the prize: the first turn never pairs, and the other campaigns
  show once each — a pair of anything else never comes up. The cards not
  turned stay face down at the end. A page that laid them out would let
  anyone pick their campaign from the console.
- **A no-pair** turns back after a second. The cards are buttons: the
  keyboard turns them too, and each reads out its face once turned.
- **Remembered** like the others: opened again, the pair found is face
  up.
- **Two layouts:** `"modal"` and `"sheet"`; on a narrow screen, a sheet.

| Option | | Default |
|---|---|---|
| `open` | `() => result`, or a promise of one — the prize and the other campaigns | — |
| `claim` | `(values, prize) => result` — a win's code, once the form is sent | the prize |
| `pairs` | how many pairs, 2–6 | `3` |
| `layout` | `"modal"` or `"sheet"` | `"modal"` |
| `id`, `title`, `text`, `fields`, `consents`, `button`, `labels`, `onResult`, `onClose` | as for the wheel | |

## The side tab

A word on the edge of the screen — "10% off" — that opens a window when
pressed. Often what a closed window leaves behind: the visitor closed the
sign-up without a code, and the offer waits on the edge.

```ts
import { openSignup, showTab } from "@plusguard/promo";

function offer() {
    openSignup({
        // …
        onClose: (result) => {
            if (!result) showTab({ id: "offer", label: "10% off", onOpen: offer });
        },
    });
}
```

- Read bottom to top on either edge; a small × takes it away.
- **Pressed, it goes** and opens its window (`removeOnOpen: false` keeps
  it).
- **One for each `id`:** a second tab with the same id takes the first
  one's place. Several ids, several tabs — set `top` to keep them apart.
- Not remembered: whether it comes back on the next page is the site's
  call, like every scenario.

| Option | | Default |
|---|---|---|
| `label` | the words on it | — |
| `onOpen` | what a press does | — |
| `id` | one tab for each | a new one |
| `side` | `"right"` or `"left"` | `"right"` |
| `top` | where along the edge, as CSS | `"50%"` |
| `removeOnOpen` | pressed, the tab goes | `true` |
| `closable` | a × to take it away | `true` |
| `onDismiss` | after the × | — |
| `labels` | `close`, read out on the × | English |

`showTab` returns `{ element, remove }`.

## The corner card

A small card in a corner of the page — an offer with its code, a product,
a word of trust. Not a window: nothing behind it is locked or dimmed.

```ts
import { showCorner } from "@plusguard/promo";

showCorner({
    id: "flash",
    badge: "Flash sale",
    title: "Linen shirt dress",
    text: "20% off for the next two hours.",
    image: "/products/linen-dress.jpg",
    action: { label: "See the dress", href: "/linen-dress" },
    tab: "Flash sale", // closed, it folds into a side tab that brings it back
});
```

- **What it holds:** a `badge`, the `title`, a `text`, a picture on its
  left, a `code` with Copy beside it, a button (`action`: a link, or
  `onClick`). Any of them, but the title.
- **Closed** with its × or Escape: gone — or, with `tab`, folded into a
  side tab on its own edge that brings it back (the same `id`).
- **One for each `id`:** a second card takes the first one's place.
- **On a narrow screen** it runs across the bottom, a little in from the
  edges.
- The code here is one the site gives everyone (`WELCOME10`); a code for
  one visitor comes from the sign-up, the wheel or the scratch card.

| Option | | Default |
|---|---|---|
| `title` | | — |
| `text`, `badge` | | none |
| `image`, `imageAlt` | a picture beside the words | none |
| `code` | a code to copy | none |
| `action` | `{ label, href }` or `{ label, onClick }` | none |
| `id` | one card for each | a new one |
| `corner` | `"bottom-left"`, `"bottom-right"`, `"top-left"`, `"top-right"` | `"bottom-left"` |
| `tab` | closed, it folds into a side tab with these words | none |
| `onClose` | after the visitor closed it | — |
| `labels` | `close`, `copy`, `copied` | English |

`showCorner` returns `{ element, remove }`; `remove` takes away whatever the
id shows then — the card, or the tab it folded into.

## The cart goal bar

What is left to free shipping or the next discount, and a bar filling
towards it — one goal, or tiers marked on the way. In the cart drawer,
across the top or the bottom of the page, or as one of the top bar's
messages — the "this much more" nudge.

```ts
import { showCartGoal } from "@plusguard/promo";

const goal = showCartGoal({
    total: cart.total,
    currency: "TRY",
    steps: [
        { at: 1000, label: "free shipping" },
        { at: 2000, label: "5% off" },
        { at: 3000, label: "10% off" },
    ],
    target: document.querySelector(".cart-drawer"),
    onReach: (step) => analytics.track("goal", step.label),
});

cart.on("change", () => goal.update(cart.total));
```

- **The words** say what is left to the next goal — "₺150 more for free
  shipping" — and, past the last, that it is theirs. `goalLeft` and
  `goalDone` hold them, `{amount}` and `{goal}` in bold.
- **Tiers:** a dot on the bar for each goal, its words under it; a goal
  reached turns its dot. The bar runs to the last goal.
- **The cart changes:** call `update(total)`; the bar slides, and a goal
  just crossed makes it glow once and calls `onReach`. Not on the first
  paint: a cart that opens already past a goal says so, quietly.
- **Where:** inside `target` it sits in the page's flow; without one it is
  fixed across the `top` or the `bottom`, with a × (`closable: false` to
  keep it).
- **In the top bar:** `place: "bar"` — one of the bar's messages, a thin
  line under the words filling towards the next goal. An empty cart reads
  where the first goal starts ("free shipping over ₺1,000", `goalStart`);
  then what is left, then that it is theirs. As the cart changes, the bar
  turns to it, whichever message it was on. Show the bar first: `bar` is
  its id, none the last one shown; with no bar open it goes across the
  top. A bar shown again with the same id leaves it out — show the goal
  again after it. Let the goal say the free shipping: leave that message
  out of the bar's own.

```ts
showBar({ id: "top", messages: [{ text: "10% off your first order:", code: "HELLO10" }, "Easy returns within 14 days"] });

const goal = showCartGoal({
    total: cart.total,
    currency: "TRY",
    steps: [{ at: 1000, label: "free shipping" }],
    place: "bar",
    bar: "top",
});

cart.on("change", () => goal.update(cart.total));
```
- The goals are the site's own — the same ones its checkout applies.

| Option | | Default |
|---|---|---|
| `total` | the cart total now | — |
| `steps` | `{ at, label }` — one goal or tiers, in any order | — |
| `target` | an element to sit in: a cart drawer, the cart page | none: fixed on the page |
| `place` | without a target: `"top"`, `"bottom"`, `"bar"` (in the top bar) | `"top"` |
| `bar` | with `"bar"`: the top bar's id | the last one shown |
| `currency` | an ISO code for the amounts, in the page's language | none: plain numbers |
| `format` | your own: `(amount) => "₺150"` | — |
| `closable` | at the top or bottom, a × | `true` |
| `id` | one bar for each | a new one |
| `onReach` | a goal crossed as the total grew | — |
| `labels` | `goalLeft`, `goalDone`, `goalStart`, `close` | English |

`showCartGoal` returns `{ element, update, remove }`. The bar is a
`progressbar`, its words read out as they change.

## The coupon with products

A code for everyone and a few products to come back for — what is in the
cart, what goes with it, the best sellers. For a cart left behind, and for
the back button from an ad: "Before you go, take a look".

```ts
import { openPicks } from "@plusguard/promo";

openPicks({
    layout: "page",
    title: "Before you go, take a look",
    coupon: { code: "STAY10", text: "10% off — today only" },
    products: bestSellers.map((p) => ({
        name: p.name,
        price: p.priceText, // as the store shows it
        was: p.oldPriceText,
        image: p.image,
        href: p.url,
    })),
    onAdd: (product, i) => cart.add(bestSellers[i].id),
    leave: { label: "Leave anyway", onClick: () => history.back() },
});
```

- **The products are the site's** — the same ones its pages show, their
  prices as it writes them. Up to four in a row; in a sheet, a row to
  swipe; on a phone's whole page, two to a row.
- **The products may come later.** Give a promise of them and the window
  opens at once, the coupon in it, grey places where the products will be,
  each the size of a real one. If they do not come, the coupon stays:

  ```ts
  openPicks({
      title: "Before you go, take a look",
      coupon: { code: "STAY10" },
      products: fetch("/api/best-sellers").then((r) => r.json()),
      placeholders: 4, // how many are expected
  });
  ```

- **The coupon** is one code for everyone (`STAY10`), with Copy; a code
  for one visitor comes from the sign-up, the wheel or the scratch card.
- **Ways out:** "Continue shopping" closes it; `leave` adds a second one
  under it — "Leave anyway", `history.back()`.
- **The back button.** Browsers skip a history entry a page added before
  the visitor touched it, so the trap is set after the first tap: push an
  entry then, and open this on `popstate`.
- **Three layouts:** `"modal"`, `"sheet"`, `"page"` (the whole screen).
  On a narrow screen a modal opens as a sheet; a page stays a page.

| Option | | Default |
|---|---|---|
| `title` | | — |
| `text` | | none |
| `coupon` | `{ code, text? }` | none |
| `products` | `{ name, price, was?, image?, imageAlt?, href?, badge? }`, a list — or a promise of one | — |
| `placeholders` | with a promise: how many grey places meanwhile | `4` |
| `layout` | `"modal"`, `"sheet"`, `"page"` | `"modal"` |
| `onAdd` | `(product, index)` — an "Add to cart" button on each; a promise keeps it busy | none |
| `leave` | `{ label, onClick }` — a second way out | none |
| `button` | the main button's words | `Continue shopping` |
| `onClose` | after it closed | — |
| `labels` | `add`, `added`, `copy`, `copied`, `continue`, `close` | English |

## The countdown

The time left to an offer, in boxes that tick: a campaign's end, the same
for everyone, or a visitor's own minutes. In the page — a product page,
the cart — or across its top or bottom.

```ts
import { showCountdown } from "@plusguard/promo";

showCountdown({
    until: "2026-11-30T23:59:59+03:00",
    title: "Black Friday ends in",
    code: "BF20",
    place: "top",
    ended: "Black Friday is over",
});

// Or 15 minutes for each visitor, kept under its id:
showCountdown({ id: "cart-5", minutes: 15, title: "5% off your cart", code: "CART5", target: drawer });
```

- **Two kinds of end.** `until` is a moment for everyone — give it with
  its time zone. `minutes` runs from the first time a visitor sees it,
  kept in this browser under the `id` (`pg-promo-clocks`): a reload goes on
  counting. A timer that starts again on every visit is one customers see
  through — and the site's own code should stop working when it ends.
- **The clock** shows days only while there are some, its digits steady as
  they change. It is a `timer`, read out once a minute, not every second.
- **At the end:** `ended` puts its words in place of the clock and takes
  the code away; without it, the countdown goes. `onEnd` is called either
  way.
- **Beside it:** a `code` with Copy, or an `action` (a link, or a click).
- **Where:** inside `target`, in the page's flow; without one, fixed
  across the `top` or the `bottom`, with a ×.

| Option | | Default |
|---|---|---|
| `until` | a `Date`, a time string or a number — the same end for everyone | — |
| `minutes` | or each visitor's own, from the first sight | `15` |
| `title`, `text` | | none |
| `code` | a code to copy | none |
| `action` | `{ label, href }` or `{ label, onClick }` | none |
| `target` | an element to sit in | none: fixed on the page |
| `place` | without a target: `"top"`, `"bottom"` | `"top"` |
| `closable` | without a target, a × | `true` |
| `id` | one countdown for each; a visitor's minutes kept under it | a new one |
| `ended`, `onEnd` | the words at the end; called at the end | none: it goes |
| `labels` | `days`, `hours`, `minutes`, `seconds`, `copy`, `copied`, `close` | English |

`showCountdown` returns `{ element, remove }`. `forgetPromo(id)` forgets
a visitor's minutes too.

## The announcement

A picture, a few words, a code or a button — no form and no game: a new
collection, a sale, a word of trust at the checkout. The picture may come
fogged; the visitor wipes it clear with a finger or the mouse.

```ts
import { openNotice } from "@plusguard/promo";

openNotice({
    id: "summer",
    image: "/promo/summer.jpg",
    imageRatio: "auto", // the picture's own shape
    wipe: "Wipe to see", // the picture fogged, these words on it
    offer: "Up to 40% off",
    title: "The summer collection is here",
    code: "SUMMER",
    action: { label: "Shop the collection", href: "/summer" },
});
```

- **The fog** is the picture itself, blurred, with a haze and a few drops.
  Half wiped, it goes by itself. It only hides the picture: the words and
  the code are there for everyone from the start, the keyboard too. It
  comes with the picture, which is not seen before it.
- **Under the words:** a `code` with Copy, an `action` (a link, or a
  click), or both; "Continue shopping" closes it. A link leaves the window
  open behind it.
- **The picture's shape:** a 16:10 band by default, the picture cropped
  to it; `imageRatio` gives another, or `"auto"` the picture's own — a 4:5
  poster stays 4:5. Its box carries the shape, the picture fills it. A
  wide one goes across the top; a tall or square one stands beside the
  words in a modal (`data-pg-promo-tall`), and across the top of a sheet,
  cropped past half the screen.
- **Two layouts:** `"modal"` and `"sheet"`; on a narrow screen, a sheet,
  the picture across its top.

| Option | | Default |
|---|---|---|
| `title` | | — |
| `text`, `offer` | the words; large above the title | none |
| `image`, `imageAlt` | a picture across the top | none |
| `imageRatio` | its shape: `"4 / 5"`, or `"auto"` for the picture's own | `"16 / 10"`, a band |
| `wipe` | fogs the picture; the words on the fog | none |
| `code` | a code to copy | none |
| `action` | `{ label, href }` or `{ label, onClick }` | none: "Continue shopping" |
| `layout` | `"modal"` or `"sheet"` | `"modal"` |
| `id` | its showings and closes kept under it (see how often) | none |
| `labels`, `onClose` | | |

## Pictures

`image` — in the sign-up, the corner card, a product, the announcement — is
an address, or a picture with its files: the browser takes the format it
knows, at the width it needs.

```ts
openNotice({
    title: "The summer collection is here",
    imageRatio: "auto",
    image: {
        src: "/promo/summer.jpg",
        srcset: "/promo/summer-360.jpg 360w, /promo/summer.jpg 720w",
        sizes: "(min-width: 40rem) 29rem, 100vw",
        sources: [
            {
                type: "image/avif",
                srcset: "/promo/summer-360.avif 360w, /promo/summer-720.avif 720w",
                sizes: "(min-width: 40rem) 29rem, 100vw",
            },
        ],
        width: 720, // its shape, known before the file is here
        height: 900,
    },
});
```

- **`sources`** are the `<source>`s of a `<picture>`: `srcset`, and `type`,
  `sizes`, `media` where needed.
- **A promise of a picture** works too: the window opens, the picture comes.
- **Grey until loaded** with the [image](https://github.com/omisilli/image)
  package on the site: the pictures are marked for it (`data-pg-image`).

## The top bar

One line above the page — free shipping, a code, easy returns — a few
messages in turn, a clock beside them.

```ts
import { showBar } from "@plusguard/promo";

showBar({
    id: "top-bar",
    place: "sticky",
    until: "2026-11-30T23:59:59+03:00",
    messages: [
        { text: "Free shipping over ₺1,000", href: "/shipping" },
        { text: "10% off your first order:", code: "HELLO10" },
        "Easy returns within 14 days",
    ],
});
```

- **Where:** at the start of `<body>` (or of `target`), in the flow;
  `"sticky"` keeps it at the top as the page scrolls; `"fixed"` puts it
  over the top of the page from the start — the page's own header under
  it. Closed, it folds up.
- **One height:** every message sits in the same place, so the bar is as
  tall as the tallest — one with a code — and does not jump as they turn.
- **Messages in turn** every `every` seconds; they wait while the pointer
  or the focus is on the bar, and the arrows step through them. On a narrow
  screen the arrows give way to the words.
- **The clock** — `until` for everyone, or `minutes` for each visitor, as
  the countdown's — goes when it ends.
- **The ×** is remembered under the `id`: ask `shouldShowPromo` before you
  show it again.

| Option | | Default |
|---|---|---|
| `messages` | strings, or `{ text, href?, code? }` | — |
| `every` | seconds each stays | `4` |
| `until`, `minutes` | a clock beside them | none |
| `place` | `"flow"`, `"sticky"`, `"fixed"` | `"flow"` |
| `target` | an element to sit at the start of | `<body>` |
| `closable` | a × | `true` |
| `id` | one bar for each; its close kept under it | a new one |
| `labels` | `previous`, `next`, `announcement`, `days`, `copy`, `copied`, `close` | English |

`showBar` returns `{ element, remove }`.
The cart goal can be one of its messages — `showCartGoal({ place: "bar" })`,
under [the cart goal bar](#the-cart-goal-bar).

## The app + QR

A code for the first order in the app. On a computer, a QR to scan with
the phone; on a phone, the button of its store.

```ts
import { openApp } from "@plusguard/promo";

openApp({
    offer: "₺100 off",
    title: "Your first order in the app",
    url: "https://example.com/app", // one link that sends each phone to its store
    ios: "https://apps.apple.com/app/…",
    android: "https://play.google.com/store/apps/details?id=…",
    code: "APP100",
});
```

- **The QR is drawn here**, with no library: byte mode, error correction
  level M, the version as small as the link allows. `qrModules(text)`
  gives its modules, for a QR of your own.
- **Dark on light** in a dark page too — phones read it best so —
  `--pg-promo-qr-size` wide.
- **The device** is read from the browser — an iPhone or iPad, an Android
  phone, or a computer; `device` says it instead. On a phone the main
  button opens its store (`ios`, `android`, or `url`); on a computer the
  stores are plain words under the QR, no official badges.

| Option | | Default |
|---|---|---|
| `title`, `text`, `offer` | | — |
| `url` | in the QR; on a phone without its store's link, the button | — |
| `ios`, `android` | each store's link | none |
| `code` | a code to copy | none |
| `device` | `"ios"`, `"android"` or `"computer"` | read from the browser |
| `layout` | `"modal"` or `"sheet"` | `"modal"` |
| `id`, `labels`, `onClose` | | |

## When

The moments the scenarios wait for. Each calls the site's function when
it comes — once, unless `once: false` — and returns a function that stops
it. While a window is open it waits for it to close, so two never stack.

```ts
import { getPromoVisitor, whenExitIntent, whenBackButton, shouldShowPromo, openSignup, openPicks } from "@plusguard/promo";

const visitor = getPromoVisitor();

if (visitor.visits === 1 && shouldShowPromo("exit")) {
    whenExitIntent(() => openSignup({ id: "exit" /* … */ }));
}

if (visitor.source === "instagram") {
    whenBackButton(() =>
        openPicks({ leave: { label: "Leave anyway", onClick: () => history.back() } /* … */ }),
    );
}
```

| | When it fires | Options |
|---|---|---|
| `whenExitIntent` | on a computer, the pointer leaves the top of the window; on a phone, a quick scroll back up after reading down the page, or a return to the tab after a while away | `after` seconds on the page first (`3`), `away` seconds for the return (`5`; `0` for none), `once` |
| `whenIdle` | no touch, key, pointer or scroll for a while, the page in view | `seconds` (`30`), `once` |
| `whenScrolled` | the page read down to a share of it — again only after going back above it | `percent` (`50`), `once` |
| `whenTimeOnPage` | a while on the page, counted while it is in view | `seconds` (`10`) |
| `whenBackButton` | the back button — see below | |

- **The back button.** Browsers skip a history entry a page added before
  the visitor touched it, so `whenBackButton` adds one after the first tap
  or key; back lands on the page again and calls the function. To leave
  after all, the site calls `history.back()`. The router's own state is
  kept in the entry — Next.js and the like go on working.
- **Who the visitor is:** `getPromoVisitor()` gives `{ visits, pages,
  first, source?, medium?, campaign?, referrer?, device }` — visits in this
  browser, pages in this visit, the `utm_` words and the site it came
  from on the visit's first page, `"ios"`, `"android"` or `"computer"`.
  The first call on a page counts the page: call it on every page.
  Kept under `pg-promo-visitor`; `forgetPromo()` forgets it.
- **What the site knows** — something added to the cart, a wrong coupon,
  a favourite, an order — it tells itself: those are its own events.

## The tab's title

While the visitor is on another tab, this one's title says something —
"Your cart is waiting" — in turn with its own; back on the page, it is its
own again. The tab's icon can change with it.

```ts
import { showAwayTitle } from "@plusguard/promo";

// When the cart has something in it:
const away = showAwayTitle({ messages: ["🛍️ Your cart is waiting", "10% off inside"], icon: "/gift.png" });

// Emptied:
away.remove();
```

- One at a time: a second call takes the first one's place.
- The words and the page's title change every `every` seconds (default
  `2`). A browser slows a hidden tab's timers, so a little slower there.
- Keep it for a reason — a full cart, a code waiting. A title that calls
  on every page is one visitors learn to ignore.

## How often

Each window with an `id` counts its showings in this visit
(`sessionStorage`, `pg-promo-visit`) and its closes without a result
(`localStorage`, `pg-promo-seen`); the bar, the side tab, the corner card
and the countdown count their closes. Before showing one, ask the rules:

```ts
import { shouldShowPromo, openSignup, promoOrdered } from "@plusguard/promo";

if (shouldShowPromo("first-order", { perVisit: 1, daysAfterClose: 7 })) {
    openSignup({ id: "first-order" /* … */ });
}

// On the thank-you page:
promoOrdered();
```

| Rule | | Default |
|---|---|---|
| `perVisit` | times in a visit; `0` for no limit | `1` |
| `daysAfterClose` | days to wait after a close; `0` to show again | `7` |
| `afterOrder` | shows after an order | `false`: never again |
| `afterResult` | shows when the visitor already has its result | `false` |

`getPromoSeen(id)` gives what is kept: `{ shown, closed?, ordered? }`.
`forgetPromo(id)` forgets one; `forgetPromo()` forgets all of it, the
order too.

## Labels

The words every window uses, in English unless given:

| Label | | Default |
|---|---|---|
| `close` | the close button, read out | `Close` |
| `spin`, `spinning` | the wheel's button, and while it turns | `Spin`, `Spinning…` |
| `claim`, `claiming` | the sign-up's and the scratch card's form button, and while it waits | `Show my code`, `One moment…` |
| `email` | the sign-up's e-mail field, when it has no `fields` | `E-mail` |
| `retry` | the games' "try again" when the site did not answer | `Try again` |
| `pick` | under the gift boxes | `Pick a box` |
| `pairs`, `card` | under the memory cards; a card face down, read out | `Turn two cards — find a pair`, `Card {n}` |
| `scratch` | on the foil | `Scratch here` |
| `revealAll` | under the card | `Reveal it all` |
| `goalLeft`, `goalDone` | the cart goal bar: on the way, and past the last goal | `{amount} more for {goal}`, `{goal} — it's yours!` |
| `goalStart` | the cart goal in the top bar, an empty cart | `{goal} over {amount}` |
| `copy`, `copied` | the code's button | `Copy`, `Copied` |
| `add`, `added` | a product's button in the coupon with products | `Add to cart`, `Added` |
| `days`, `hours`, `minutes`, `seconds` | under the countdown's numbers | `days`, `hrs`, `min`, `sec` |
| `continue` | under the result | `Continue shopping` |
| `announcement`, `previous`, `next` | the top bar, read out; its arrows | `Announcement`, `Previous`, `Next` |
| `scan`, `getApp` | under the QR; a phone's store button | `Scan it with your phone's camera`, `Get the app` |
| `error` | when `spin`, `submit`, `scratch`, `open` or `claim` fails | `Something went wrong. Please try again.` |

## CSS

Every window, set on `:root` or `.pg-promo`:

| Property | | Default |
|---|---|---|
| `--pg-promo-bg`, `--pg-promo-fg`, `--pg-promo-muted` | the window | `#f4f4f5`, `#18181b`, `#52525b` |
| `--pg-promo-accent`, `--pg-promo-accent-ink` | the button | `#3f3f46`, `#fff` |
| `--pg-promo-line`, `--pg-promo-field-bg`, `--pg-promo-field-radius` | the fields | `#e4e4e7`, `#fff`, `999px` |
| `--pg-promo-radius` | the modal's and the sheet's corners | `1.5rem` |
| `--pg-promo-side-width` | the side panel | `56rem` |
| `--pg-promo-backdrop`, `--pg-promo-blur` | behind it | `rgb(0 0 0 / 0.45)`, `6px` |
| `--pg-promo-close-bg`, `--pg-promo-close-ink` | the close button | `#18181b`, `#fff` |
| `--pg-promo-code-bg`, `--pg-promo-code-line` | the code ticket | `#e4e4e7`, `#71717a` |
| `--pg-promo-error` | the form's error | `#dc2626` |
| `--pg-promo-offer` | the sign-up's offer, the scratch card's prize, the corner card's badge, the coupon's words and a product's badge | `#d9480f` |
| `--pg-promo-scratch-card`, `--pg-promo-scratch-bg` | the scratch card and the memory cards' board; under the foil, a card's face | `#f39c1f`, `#fff` |
| `--pg-promo-memory-back` | a memory card's back | `--pg-promo-offer` |
| `--pg-promo-tab-bg`, `--pg-promo-tab-ink`, `--pg-promo-tab-radius` | the side tab | `#18181b`, `#fff`, `0.75rem` |
| `--pg-promo-tab-top` | where along the edge (set by `top`) | `50%` |
| `--pg-promo-z` | the side tab, the corner card, the goal bar, the countdown and the top bar above the page | `2147482000` |
| `--pg-promo-corner-width`, `--pg-promo-corner-inset`, `--pg-promo-corner-radius` | the corner card | `21rem`, `1rem`, `1rem` |
| `--pg-promo-goal-bar`, `--pg-promo-goal-track`, `--pg-promo-goal-height` | the goal bar: its fill, its track, how thick | `#16a34a`, `#e4e4e7`, `0.5rem` |
| `--pg-promo-bar-goal-bar`, `--pg-promo-bar-goal-track`, `--pg-promo-bar-goal-height`, `--pg-promo-bar-goal-width` | the cart goal in the top bar: its line's fill, track, thickness, width | `#4ade80`, `rgb(255 255 255 / 0.25)`, `3px`, `28rem` |
| `--pg-promo-goal-bg`, `--pg-promo-goal-radius`, `--pg-promo-goal-width` | its box; across the page, how wide its words and bar run | `--pg-promo-bg`, `0.75rem`, `34rem` |
| `--pg-promo-goal-done`, `--pg-promo-goal-ring` | a goal reached; the ring round each dot | `#15803d`, `#fff` |
| `--pg-promo-countdown-box`, `--pg-promo-countdown-ink` | the countdown's boxes and their digits | `#18181b`, `#fff` |
| `--pg-promo-countdown-bg`, `--pg-promo-countdown-radius` | its box | `--pg-promo-bg`, `0.75rem` |
| `--pg-promo-foil`, `--pg-promo-foil-shine`, `--pg-promo-foil-ink` | the foil and its words | `#b4b4bd`, `#ececf1`, `#52525b` |
| `--pg-promo-gift`, `--pg-promo-gift-ribbon` | the gift boxes' paper and ribbon | `#d9480f`, `#ffd43b` |
| `--pg-promo-fog`, `--pg-promo-fog-ink` | the announcement's fog over the picture, and its words | `rgb(255 255 255 / 0.4)`, `#3f3f46` |
| `--pg-promo-bar-bg`, `--pg-promo-bar-ink`, `--pg-promo-bar-height` | the top bar | `#18181b`, `#fff`, `2.5rem` |
| `--pg-promo-qr-size`, `--pg-promo-qr-ink` | the QR | `11rem`, `#000` |
| `--pg-promo-picks-columns` | the products in a row (set from the script) | how many, up to 4 |
| `--pg-promo-wheel-a`, `-b`, `-c` | the slices in turn (`c`: an odd last one) | `#f39c1f`, `#fff`, `#fbd38d` |
| `--pg-promo-wheel-a-ink`, `-b-ink`, `-c-ink` | their words | `#18181b` |
| `--pg-promo-wheel-rim`, `--pg-promo-wheel-peg`, `--pg-promo-wheel-hub` | the edge, the pegs, the middle | `#fff`, `rgb(0 0 0 / 0.18)`, `#fff` |
| `--pg-promo-wheel-pointer-color`, `--pg-promo-wheel-won` | the pointer, the prize's outline | `#fff` |

The window carries `data-pg-promo-layout`, `data-pg-promo-shape` (the
layout it has now) and `data-pg-promo-state` (`working`, `scratching`, `picking`, `playing`, `result`) for
your own styles; a sign-up with a picture, `data-pg-promo-image`. The goal
bar carries `data-pg-promo-goal` (`inline`, `top`, `bottom`),
`data-pg-promo-done` past the last goal, and its dots
`data-pg-promo-reached`. The
wheel's logo, the sign-up's and the announcement's pictures, the
products' pictures and the QR sit in a `pg-imageGroup` box. The top bar
carries `data-pg-promo-bar` (`flow`, `sticky`, `fixed`); the app window
`data-pg-promo-device` (`phone`, `computer`). A product not here yet is
drawn with `data-pg-promo-grey`, marked `data-pg-skeleton` too: with the
[skeleton](https://github.com/omisilli/skeleton) package on the site, its
shimmer runs over it.

## In practice, with our other packages

The example page once more, the way we would build it on a site — start from
this one: [`examples/in-practice/static`](examples/in-practice/static/index.html),
[`examples/in-practice/react`](examples/in-practice/react/Example.tsx), and
the look they share, [`example.css`](examples/in-practice/example.css).

| Package | What it does there |
| --- | --- |
| `skeleton` | Grey before the data — the shop's products, the cart, the countdown, the scenarios, and the products in the coupon's window — each the size of the real one |
| `loading-progress` | The line along the top, until nothing on the page is `aria-busy`; again for each prize, code and picture asked for |
| `image` | The windows' pictures: grey until each is loaded |
| `scrollbar`, Lenis | The page's scroll and its bar; both step aside while a window is open |

- **Open first, fetch meanwhile.** A window that waits for its data feels
  like a dead button. Give `products` and `image` as promises: the words and
  the code are there at the press.
- **The line above the window.** A modal `<dialog>` is on the browser's top
  layer, over any `z-index` — the line would run under its backdrop. Make it
  a popover and show it again as each wait starts:

  ```html
  <div class="line" popover="manual" data-pg-loading-progress></div>
  ```

  ```js
  function ask(url) {
      const done = startLoading();
      queueMicrotask(() => {
          line.hidePopover(); // to the top again, over the window just opened
          line.showPopover();
      });
      return fetch(url).then((r) => r.json()).finally(done);
  }
  ```

  `.line` in example.css takes the browser's popover look off.
- **A picture's shape** — `imageRatio: "4 / 5"`, or its `width` and `height`
  — keeps the window from growing as the picture comes.
- **A button pressed before the campaigns are here** is not lost: it waits
  for them, and its window opens then.
- **Lenis:** `autoToggle: true` stops it while a window holds the page.

## Examples

[`examples/static`](examples/static) — open `index.html` by
double-clicking; the package comes from jsDelivr. All thirteen formats with
every setting — the cart goal bar with a small cart to fill — the tab's
title and the frequency rules to try, and the table of scenarios, Turkish
and English, with a button for each format; each trigger to set and see
fire, opening its scenario's format. The windows speak Turkish or
English. The announcement's photo is from [Unsplash](https://unsplash.com),
free to use under the Unsplash License.

[`examples/react/Example.tsx`](examples/react/Example.tsx) — the same
page in React.

[`examples/in-practice`](examples/in-practice) — the same page with our
other packages, static and React (see In practice).

## License

MIT
