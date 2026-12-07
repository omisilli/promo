# promo

Campaign formats for a store — a wheel, scratch cards, sign-up codes, exit
and back-button offers, corner cards, side tabs and a cart goal bar — with
a table of when to show each. No dependencies.

The formats come one by one. Ready: **the wheel**, **the sign-up code**,
**the scratch card**, **the side tab**, **the corner card** and **the cart
goal bar**.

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
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@plusguard/promo@0.6.0/index.css" />
<script type="module">
    import { openWheel, openSignup, openScratch, showTab, showCorner, showCartGoal } from "https://cdn.jsdelivr.net/npm/@plusguard/promo@0.6.0/dist/index.js";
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
| A date range | Black Friday, the end of the year | top bar, countdown, scratch cards, gift boxes |
| Device | a sheet on a phone; a QR for the app on a computer | wheel, app + QR |
| Not signed in | a visitor without an account | sign-up code, wheel |
| After an order | the thank-you page: a code for the next order, or bring a friend | sign-up code, scratch cards |

Every scenario needs a limit too: how often in a visit, how many days
after a close, never again after an order.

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
Half the foil off, the rest fades by itself.

```ts
import { openScratch } from "@plusguard/promo";

openScratch({
    id: "black-friday",
    tiles: 3,
    title: "Three of a kind and the discount is yours",
    fields: [{ name: "email", label: "E-mail", type: "email" }],
    scratch: (values) =>
        fetch("/api/scratch", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json()),
});
```

- **The site decides what is under the foil** — before the card shows.
  `scratch` gets the form's values (with no `fields` and no `consents`, the
  form is just the button) and answers `{ title, text?, code?, reveal }`:
  `reveal` is the text under the foil — one for every tile, or a list, one
  each. Three alike is a win: the site sends three alike with a code, or
  three apart without one.
- **A canvas foil.** The pointer wipes it; touch too, the page does not
  scroll under the finger. "Reveal it all" opens it from the keyboard, or
  for anyone who would rather not scratch.
- **Remembered** like the others: opened again, the card shows scratched,
  with its code under it.
- **Two layouts:** `"modal"` and `"sheet"`; on a narrow screen, a sheet.

| Option | | Default |
|---|---|---|
| `scratch` | `(values) => result`, or a promise of one — the site's answer | — |
| `layout` | `"modal"` or `"sheet"` | `"modal"` |
| `tiles` | `1`, or how many to match | `1` |
| `clear` | how much foil comes off before the rest goes, 0–1 | `0.5` |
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
towards it — one goal, or tiers marked on the way. In the cart drawer, or
across the top or the bottom of the page.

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
- The goals are the site's own — the same ones its checkout applies.

| Option | | Default |
|---|---|---|
| `total` | the cart total now | — |
| `steps` | `{ at, label }` — one goal or tiers, in any order | — |
| `target` | an element to sit in: a cart drawer, the cart page | none: fixed on the page |
| `place` | without a target: `"top"`, `"bottom"` | `"top"` |
| `currency` | an ISO code for the amounts, in the page's language | none: plain numbers |
| `format` | your own: `(amount) => "₺150"` | — |
| `closable` | without a target, a × | `true` |
| `id` | one bar for each | a new one |
| `onReach` | a goal crossed as the total grew | — |
| `labels` | `goalLeft`, `goalDone`, `close` | English |

`showCartGoal` returns `{ element, update, remove }`. The bar is a
`progressbar`, its words read out as they change.

## Labels

The words every window uses, in English unless given:

| Label | | Default |
|---|---|---|
| `close` | the close button, read out | `Close` |
| `spin`, `spinning` | the wheel's button, and while it turns | `Spin`, `Spinning…` |
| `claim`, `claiming` | the sign-up button, and while it waits | `Show my code`, `One moment…` |
| `email` | the sign-up's e-mail field, when it has no `fields` | `E-mail` |
| `start`, `starting` | the scratch card's button, and while it waits | `Get my card`, `One moment…` |
| `scratch` | on the foil | `Scratch here` |
| `revealAll` | under the card | `Reveal it all` |
| `goalLeft`, `goalDone` | the cart goal bar: on the way, and past the last goal | `{amount} more for {goal}`, `{goal} — it's yours!` |
| `copy`, `copied` | the code's button | `Copy`, `Copied` |
| `continue` | under the result | `Continue shopping` |
| `error` | when `spin`, `submit` or `scratch` fails | `Something went wrong. Please try again.` |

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
| `--pg-promo-offer` | the sign-up's offer, the scratch card's prize, the corner card's badge | `#d9480f` |
| `--pg-promo-scratch-card`, `--pg-promo-scratch-bg` | the scratch card, under its foil | `#f39c1f`, `#fff` |
| `--pg-promo-tab-bg`, `--pg-promo-tab-ink`, `--pg-promo-tab-radius` | the side tab | `#18181b`, `#fff`, `0.75rem` |
| `--pg-promo-tab-top` | where along the edge (set by `top`) | `50%` |
| `--pg-promo-z` | the side tab, the corner card and the goal bar above the page | `2147482000` |
| `--pg-promo-corner-width`, `--pg-promo-corner-inset`, `--pg-promo-corner-radius` | the corner card | `21rem`, `1rem`, `1rem` |
| `--pg-promo-goal-bar`, `--pg-promo-goal-track`, `--pg-promo-goal-height` | the goal bar: its fill, its track, how thick | `#16a34a`, `#e4e4e7`, `0.5rem` |
| `--pg-promo-goal-bg`, `--pg-promo-goal-radius`, `--pg-promo-goal-width` | its box; across the page, how wide its words and bar run | `--pg-promo-bg`, `0.75rem`, `34rem` |
| `--pg-promo-goal-done`, `--pg-promo-goal-ring` | a goal reached; the ring round each dot | `#15803d`, `#fff` |
| `--pg-promo-foil`, `--pg-promo-foil-shine`, `--pg-promo-foil-ink` | the foil and its words | `#b4b4bd`, `#ececf1`, `#52525b` |
| `--pg-promo-wheel-a`, `-b`, `-c` | the slices in turn (`c`: an odd last one) | `#f39c1f`, `#fff`, `#fbd38d` |
| `--pg-promo-wheel-a-ink`, `-b-ink`, `-c-ink` | their words | `#18181b` |
| `--pg-promo-wheel-rim`, `--pg-promo-wheel-peg`, `--pg-promo-wheel-hub` | the edge, the pegs, the middle | `#fff`, `rgb(0 0 0 / 0.18)`, `#fff` |
| `--pg-promo-wheel-pointer-color`, `--pg-promo-wheel-won` | the pointer, the prize's outline | `#fff` |

The window carries `data-pg-promo-layout`, `data-pg-promo-shape` (the
layout it has now) and `data-pg-promo-state` (`working`, `scratching`, `result`) for
your own styles; a sign-up with a picture, `data-pg-promo-image`. The goal
bar carries `data-pg-promo-goal` (`inline`, `top`, `bottom`),
`data-pg-promo-done` past the last goal, and its dots
`data-pg-promo-reached`. The
wheel's logo and the sign-up's picture sit in a `pg-imageGroup` box.

## Examples

[`examples/static`](examples/static) — open `index.html` by
double-clicking; the package comes from jsDelivr. The wheel, the
sign-up code, the scratch card, the side tab, the corner card and the
cart goal bar (with a small cart to fill) with every setting, and the table of scenarios — Turkish and English — with a button
for each format that is ready. The windows speak Turkish or English.

[`examples/react/Example.tsx`](examples/react/Example.tsx) — the same
page in React.

## License

MIT
