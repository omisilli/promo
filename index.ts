/*
 * promo — campaign formats for a store, and a table of when to show each.
 *
 * Thirteen formats: the wheel, the sign-up code, the scratch card, gift
 * boxes, memory cards, the side tab, the corner card, the cart goal bar, the coupon with
 * products, the countdown, the announcement, the top bar and the app + QR.
 * Three helpers: when — about to leave, idle, scrolled, a while on the
 * page, the back button, who the visitor is — the tab's title while the
 * visitor is away, and the rules for how often each may show.
 *
 *   openWheel({
 *       segments: [{ id: "p4", label: "%4" }, { id: "tl350", label: "350 TL" }, …],
 *       fields: [{ name: "phone", label: "Phone", type: "tel" }],
 *       consents: [{ name: "kvkk", html: "I have read the <a href=…>notice</a>.", required: true }],
 *       spin: (values) => fetch("/api/wheel", …).then((r) => r.json()),
 *   });
 *
 *   openSignup({
 *       offer: "10% off",
 *       fields: [{ name: "email", label: "E-mail", type: "email" }],
 *       submit: (values) => fetch("/api/signup", …).then((r) => r.json()),
 *   });
 *
 * Prizes and codes are never decided here: `spin`, `submit`, `scratch` and `open` ask the
 * site — its server picks the prize, makes the code and keeps one per
 * visitor. A page that made them would hand its codes to anyone who opens
 * the console.
 *
 * One window at a time, a <dialog>: the page under it stays still (Lenis
 * too, with its autoToggle), Escape and the close button shut it. Each
 * window with an `id` remembers its result in this browser (localStorage,
 * `pg-promo`): opened again, it shows the code it gave, not a second try.
 */

export const VERSION = "0.10.0";

export type PromoField = {
    /** The key in the values `spin` and `submit` receive. */
    name: string;
    /** Read out by screen readers; the placeholder too, unless one is given. */
    label: string;
    type?: "text" | "email" | "tel";
    placeholder?: string;
    /** Default true. */
    required?: boolean;
    /** A regular expression the value must match, as the HTML attribute. */
    pattern?: string;
    autocomplete?: string;
};

export type PromoConsent = {
    name: string;
    /** The site's own text, as HTML — so it can carry links. */
    html: string;
    /** Default false: a box for commercial messages must stay optional. */
    required?: boolean;
};

export type WheelSegment = {
    id: string;
    /** On the wheel; "\n" breaks the line. */
    label: string;
    /** The slice's own colours; by default the two of the wheel, in turn. */
    color?: string;
    ink?: string;
};

export type PromoResult = {
    /** The wheel's segment to land on; elsewhere, an id the site wants back. */
    segment?: string;
    title: string;
    text?: string;
    /** The code to copy. None: a result without one — "next time". */
    code?: string;
    /**
     * Under a scratch card's foil: one text, or one for each tile — three
     * alike for a win. By default the title.
     */
    reveal?: string | string[];
    /**
     * A scratch card's prize, won but not given yet: the form asks for the
     * details after the foil, and `claim` sends the code. By default a code
     * is a win.
     */
    win?: boolean;
    /** Gift boxes: the box picked, counted from 0. */
    picked?: number;
};

export type PromoValues = Record<string, string | boolean>;

const LABELS = {
    close: "Close",
    spin: "Spin",
    spinning: "Spinning…",
    claim: "Show my code",
    claiming: "One moment…",
    retry: "Try again",
    pick: "Pick a box",
    pairs: "Turn two cards — find a pair",
    card: "Card {n}",
    scratch: "Scratch here",
    revealAll: "Reveal it all",
    add: "Add to cart",
    added: "Added",
    days: "days",
    hours: "hrs",
    minutes: "min",
    seconds: "sec",
    announcement: "Announcement",
    previous: "Previous",
    next: "Next",
    scan: "Scan it with your phone's camera",
    getApp: "Get the app",
    goalLeft: "{amount} more for {goal}",
    goalStart: "{goal} over {amount}",
    goalDone: "{goal} — it's yours!",
    email: "E-mail",
    copy: "Copy",
    copied: "Copied",
    continue: "Continue shopping",
    error: "Something went wrong. Please try again.",
};

type Labels = typeof LABELS;

/** What every format's window takes. */
export type PromoOptions = {
    /** Remembers the result in this browser under this name. */
    id?: string;
    title?: string;
    text?: string;
    fields?: PromoField[];
    consents?: PromoConsent[];
    /** The button's word. */
    button?: string;
    labels?: Partial<Labels>;
    onResult?: (result: PromoResult) => void;
    onClose?: (result: PromoResult | null) => void;
};

export type WheelOptions = PromoOptions & {
    segments: WheelSegment[];
    /** Asks the site where the wheel stops — the values of the form in. */
    spin: (values: PromoValues) => PromoResult | Promise<PromoResult>;
    /**
     * "side": a panel from the left, half the wheel showing at its edge ·
     * "modal": in the middle, the wheel beside the form · "sheet": from the
     * bottom, the wheel above. On a narrow screen every one is a sheet.
     */
    layout?: "side" | "modal" | "sheet";
    /** An image in the middle of the wheel — the store's logo. */
    logo?: string;
    /** How long the wheel turns, in ms. Default 5000; 600 for reduced motion. */
    duration?: number;
};

export type SignupOptions = PromoOptions & {
    /** Asks the site for the code — the values of the form in. */
    submit: (values: PromoValues) => PromoResult | Promise<PromoResult>;
    /**
     * "modal": in the middle, the image beside the form · "sheet": from the
     * bottom, the image above. On a narrow screen a sheet.
     */
    layout?: "modal" | "sheet";
    /** Large, above the title: "10% off". */
    offer?: string;
    /** A picture: beside the form, or above it in a sheet. */
    image?: PromoImage | Promise<PromoImage>;
    imageAlt?: string;
    /** A link under the button that closes it: "No thanks, I'll pay full price". */
    decline?: string;
};

export type ScratchOptions = PromoOptions & {
    /**
     * Asks the site what is under the foil, as the card opens. With a form,
     * a win comes as `{ win: true }` without its code — the words above the
     * form; without one, with its code.
     */
    scratch: () => PromoResult | Promise<PromoResult>;
    /**
     * With a form: once the foil is off and it is a win, the form's values
     * in, the code out. Without it the prize from `scratch` is the result.
     */
    claim?: (values: PromoValues, prize: PromoResult) => PromoResult | Promise<PromoResult>;
    /** "modal": in the middle · "sheet": from the bottom. On a narrow screen a sheet. */
    layout?: "modal" | "sheet";
    /** One card, or tiles to match — three alike win. Default 1. */
    tiles?: number;
    /** How much of the foil comes off before it all goes, 0–1. Default 0.5. */
    clear?: number;
};

export type TabOptions = {
    /** The words on the tab: "10% off". */
    label: string;
    /** What a press does — opens a window, most often. */
    onOpen: () => void;
    /** One tab for each id: a second takes the first one's place. */
    id?: string;
    /** The edge it sits on. Default "right". */
    side?: "right" | "left";
    /** Where along the edge, as CSS: "50%", "12rem". Default "50%". */
    top?: string;
    /** Default true: pressed, the tab goes. */
    removeOnOpen?: boolean;
    /** Default true: a small × takes it away. */
    closable?: boolean;
    onDismiss?: () => void;
    labels?: Partial<Labels>;
};

export type TabHandle = {
    element: HTMLElement;
    remove: () => void;
};

export type CornerOptions = {
    title: string;
    text?: string;
    /** Small, above the title: "Flash sale". */
    badge?: string;
    /** A picture beside the words — a product, mostly. */
    image?: PromoImage | Promise<PromoImage>;
    imageAlt?: string;
    /** A code to copy — one the site gives everyone, as "WELCOME10". */
    code?: string;
    /** A button: a link, or something to do. */
    action?: { label: string; href?: string; onClick?: () => void };
    /** One card for each id: a second takes the first one's place. */
    id?: string;
    /** Default "bottom-left". */
    corner?: "bottom-left" | "bottom-right" | "top-left" | "top-right";
    /** Closed, it leaves a side tab with these words that brings it back. */
    tab?: string;
    onClose?: () => void;
    labels?: Partial<Labels>;
};

export type GoalStep = {
    /** The cart total that unlocks it. */
    at: number;
    /** What it unlocks: "free shipping", "5% off". */
    label: string;
};

export type GoalOptions = {
    /** The cart total now. */
    total: number;
    /** One goal, or tiers; in any order. */
    steps: GoalStep[];
    /** Inside this element — a cart drawer, a cart page. None: fixed on the page. */
    target?: Element;
    /**
     * Without a target: "top" or "bottom" of the page · "bar": one of the
     * top bar's messages, a thin line filling under it. Default "top".
     */
    place?: "top" | "bottom" | "bar";
    /** With place "bar": the top bar's id. None: the last one shown. No bar: the top of the page. */
    bar?: string;
    /** An ISO currency for the amounts: "TRY", "EUR". None: plain numbers. */
    currency?: string;
    /** Or your own: (amount) => "₺150". */
    format?: (amount: number) => string;
    /** At the top or bottom of the page, a × to take it away. Default true. */
    closable?: boolean;
    /** One bar for each id: a second takes the first one's place. */
    id?: string;
    /** A goal reached as the total changed. */
    onReach?: (step: GoalStep) => void;
    labels?: Partial<Labels>;
};

export type GoalHandle = {
    element: HTMLElement;
    /** The cart changed: the bar and the words follow. */
    update: (total: number) => void;
    remove: () => void;
};

export type MemoryOptions = PromoOptions & {
    /**
     * Asks the site for the prize, as the cards show: `reveal` the prize
     * first, then the other campaigns on the cards — the prize is the pair
     * found. With a form, a win comes as `{ win: true }` without its code.
     */
    open: () => PromoResult | Promise<PromoResult>;
    /** With a form: a win's code, once the form is sent. */
    claim?: (values: PromoValues, prize: PromoResult) => PromoResult | Promise<PromoResult>;
    /** "modal": in the middle · "sheet": from the bottom. On a narrow screen a sheet. */
    layout?: "modal" | "sheet";
    /** How many pairs of cards, 2–6. Default 3. */
    pairs?: number;
};

export type GiftOptions = PromoOptions & {
    /**
     * Asks the site what is in the boxes, as they show: `reveal` the chosen
     * one's prize first, then the others'. With a form, a win comes as
     * `{ win: true }` without its code.
     */
    open: () => PromoResult | Promise<PromoResult>;
    /** With a form: a win's code, once the form is sent. */
    claim?: (values: PromoValues, prize: PromoResult) => PromoResult | Promise<PromoResult>;
    /** "modal": in the middle · "sheet": from the bottom. On a narrow screen a sheet. */
    layout?: "modal" | "sheet";
    /** How many boxes. Default 3. */
    boxes?: number;
};

export type NoticeOptions = {
    title: string;
    text?: string;
    /** Large, above the title: "Free shipping". */
    offer?: string;
    /** A picture across the top. */
    image?: PromoImage | Promise<PromoImage>;
    imageAlt?: string;
    /**
     * The picture's shape: a ratio such as "4 / 5", or "auto" for the
     * picture's own. Default a band, "16 / 10". A tall or square one
     * stands beside the words in a modal.
     */
    imageRatio?: string;
    /** Fog over the picture, to wipe off with a finger: these words on it. */
    wipe?: string;
    /** A code for everyone, to copy. */
    code?: string;
    /** The main button: a link, or a click of your own. None: "Continue shopping". */
    action?: { label: string; href?: string; onClick?: () => void };
    /** "modal": in the middle · "sheet": from the bottom. On a narrow screen a sheet. */
    layout?: "modal" | "sheet";
    /** For the frequency rules: its showings and closes are kept under it. */
    id?: string;
    labels?: Partial<Labels>;
    onClose?: () => void;
};

export type BarMessage = {
    text: string;
    /** The words as a link. */
    href?: string;
    /** A code for everyone, to copy, after the words. */
    code?: string;
};

export type BarOptions = {
    /** One, or a few in turn. */
    messages: (string | BarMessage)[];
    /** Seconds each stays, when there are a few. Default 4. */
    every?: number;
    /** A clock after the words: the same end for everyone… */
    until?: Date | string | number;
    /** …or minutes for each visitor, kept under the `id`. */
    minutes?: number;
    /** Where: the start of this element. Default the top of <body>, in the page's flow. */
    target?: Element;
    /**
     * "flow": at the start of the page, scrolled away with it · "sticky":
     * the same, but it stays at the top as the page scrolls · "fixed": over
     * the top of the page from the start. Default "flow".
     */
    place?: "flow" | "sticky" | "fixed";
    /** A × to take it away. Default true. */
    closable?: boolean;
    id?: string;
    labels?: Partial<Labels>;
};

export type AppOptions = {
    title: string;
    text?: string;
    /** Large, above the title: "10% off in the app". */
    offer?: string;
    /** The app's link — one that sends each phone to its store. In the QR on a computer. */
    url: string;
    /** Each store's own link, for the button on a phone. */
    ios?: string;
    android?: string;
    /** A code for the app's first order, to copy. */
    code?: string;
    /** "modal": in the middle · "sheet": from the bottom. On a narrow screen a sheet. */
    layout?: "modal" | "sheet";
    /** Who is looking; by default read from the browser. */
    device?: "ios" | "android" | "computer";
    /** For the frequency rules: its showings and closes are kept under it. */
    id?: string;
    labels?: Partial<Labels>;
    onClose?: () => void;
};

export type AwayOptions = {
    /** What the tab says while the visitor is elsewhere — one, or a few in turn. */
    messages: string | string[];
    /** Seconds between the words and the page's own title. Default 2. */
    every?: number;
    /** An icon for the tab meanwhile. */
    icon?: string;
};

export type LimitRules = {
    /** How many times in a visit. Default 1; 0 for no limit. */
    perVisit?: number;
    /** Days to wait after the visitor closed it. Default 7; 0 to show again. */
    daysAfterClose?: number;
    /** Shows after an order too. Default false: never again once they ordered. */
    afterOrder?: boolean;
    /** Shows when the visitor already has its code. Default false. */
    afterResult?: boolean;
};

/** A picture: its address, or its files for the browser to choose from. */
export type PromoImage =
    | string
    | {
          src: string;
          srcset?: string;
          sizes?: string;
          /** Other formats or crops, the first that fits: `<source>`s of a `<picture>`. */
          sources?: { srcset: string; type?: string; sizes?: string; media?: string }[];
          /** Its own size, in pixels: its shape, known before the file is here. */
          width?: number;
          height?: number;
      };

export type PickProduct = {
    name: string;
    /** As the store shows it: "₺1,250". */
    price: string;
    /** The price before, struck through. */
    was?: string;
    image?: PromoImage | Promise<PromoImage>;
    imageAlt?: string;
    href?: string;
    /** A word on the picture: "-20%", "Best seller". */
    badge?: string;
};

export type PicksOptions = {
    title: string;
    text?: string;
    /** A code for everyone, with its words: "10% off — today only". */
    coupon?: { code: string; text?: string };
    /** The products — or a promise of them: the window opens at once, grey where they come. */
    products: PickProduct[] | Promise<PickProduct[]>;
    /** With a promise: how many grey places meanwhile. Default 4. */
    placeholders?: number;
    /**
     * "modal": in the middle · "sheet": from the bottom · "page": the whole
     * screen. On a narrow screen a modal is a sheet; a page stays a page.
     */
    layout?: "modal" | "sheet" | "page";
    /** An "Add to cart" button on each product: the site puts it in the cart. */
    onAdd?: (product: PickProduct, index: number) => void | Promise<void>;
    /** A second way out, under "Continue shopping": "Leave anyway". */
    leave?: { label: string; onClick: () => void };
    /** The main button; by default "Continue shopping", which closes it. */
    button?: string;
    /** For the frequency rules: its showings and closes are kept under it. */
    id?: string;
    labels?: Partial<Labels>;
    onClose?: () => void;
};

export type CountdownOptions = {
    /** When it ends, the same for everyone: the campaign's last moment. */
    until?: Date | string | number;
    /**
     * Or minutes for each visitor, from the first time it shows. Kept with
     * the `id`: a reload goes on counting, it does not start again.
     */
    minutes?: number;
    /** "Black Friday ends in". */
    title?: string;
    text?: string;
    /** A code for everyone, to copy. */
    code?: string;
    /** A button: a link, or a click of your own. */
    action?: { label: string; href?: string; onClick?: () => void };
    /** Inside this element — a product page, the cart. None: fixed on the page. */
    target?: Element;
    /** Without a target: "top" or "bottom" of the page. Default "top". */
    place?: "top" | "bottom";
    /** Without a target, a × to take it away. Default true. */
    closable?: boolean;
    /** One countdown for each id; with `minutes`, the visitor's end is kept under it. */
    id?: string;
    /** At the end: these words in place of the clock. None: it goes. */
    ended?: string;
    onEnd?: () => void;
    labels?: Partial<Labels>;
};

export type PromoHandle = {
    dialog: HTMLDialogElement;
    close: () => void;
};

// --- Remembered results. ---

const KEY = "pg-promo";

function results(): Record<string, PromoResult> {
    try {
        return JSON.parse(localStorage.getItem(KEY) || "{}").results || {};
    } catch {
        return {};
    }
}

function remember(id: string, result: PromoResult | null) {
    try {
        const all = results();
        if (result) all[id] = result;
        else delete all[id];
        localStorage.setItem(KEY, JSON.stringify({ results: all }));
    } catch {}
}

/** The result this browser was given for a window — null if none. */
export function getPromoResult(id: string): PromoResult | null {
    return results()[id] ?? null;
}

/** Forgets one window's result, or — with no id — every one. */
export function forgetPromo(id?: string) {
    if (id) {
        remember(id, null);
        clock(id, null);
        seen((all) => delete all.closed[id]);
        visit((all) => delete all[id]);
        return;
    }
    try {
        localStorage.removeItem(KEY);
        localStorage.removeItem(CLOCKS);
        localStorage.removeItem(SEEN);
        sessionStorage.removeItem(VISIT);
        localStorage.removeItem(VISITOR);
        sessionStorage.removeItem(VISITOR);
        counted = false;
    } catch {}
}

// A countdown's end for one visitor, kept so a reload does not start it again.
const CLOCKS = "pg-promo-clocks";
function clock(id: string, end?: number | null): number | undefined {
    try {
        const all: Record<string, number> = JSON.parse(localStorage.getItem(CLOCKS) || "{}");
        if (end === undefined) return all[id];
        if (end === null) delete all[id];
        else all[id] = end;
        localStorage.setItem(CLOCKS, JSON.stringify(all));
    } catch {}
    return end ?? undefined;
}

// --- How often: showings in this visit, closes and an order in this browser. ---

const SEEN = "pg-promo-seen";
const VISIT = "pg-promo-visit";
type Seen = { closed: Record<string, number>; ordered?: number };

function seen(change?: (all: Seen) => void): Seen {
    let all: Seen = { closed: {} };
    try {
        all = { closed: {}, ...JSON.parse(localStorage.getItem(SEEN) || "{}") };
        if (change) {
            change(all);
            localStorage.setItem(SEEN, JSON.stringify(all));
        }
    } catch {}
    return all;
}

function visit(change?: (all: Record<string, number>) => void): Record<string, number> {
    let all: Record<string, number> = {};
    try {
        all = JSON.parse(sessionStorage.getItem(VISIT) || "{}");
        if (change) {
            change(all);
            sessionStorage.setItem(VISIT, JSON.stringify(all));
        }
    } catch {}
    return all;
}

const shown = (id?: string) => id && visit((all) => (all[id] = (all[id] ?? 0) + 1));
const closed = (id?: string) => id && seen((all) => (all.closed[id] = Date.now()));

/**
 * Whether the thing kept under `id` may show now, by the rules. A window
 * counts its showings and its closes by itself; the bar, the tab, the
 * corner card and the countdown count their closes.
 */
export function shouldShowPromo(id: string, rules: LimitRules = {}): boolean {
    const { perVisit = 1, daysAfterClose = 7, afterOrder = false, afterResult = false } = rules;
    const all = seen();
    if (all.ordered && !afterOrder) return false;
    if (perVisit > 0 && (visit()[id] ?? 0) >= perVisit) return false;
    const at = all.closed[id];
    if (at && daysAfterClose > 0 && Date.now() - at < daysAfterClose * 86_400_000) return false;
    const r = getPromoResult(id);
    if (r && !(r.win && !r.code) && !afterResult) return false;
    return true;
}

/** What is kept for `id`: its showings in this visit, when it was last closed, when the visitor ordered. */
export function getPromoSeen(id: string): { shown: number; closed?: number; ordered?: number } {
    const all = seen();
    return { shown: visit()[id] ?? 0, closed: all.closed[id], ordered: all.ordered };
}

/** Tells the package the visitor ordered — on the thank-you page. */
export function promoOrdered() {
    seen((all) => (all.ordered = Date.now()));
}

// --- Elements. ---

const SVG = "http://www.w3.org/2000/svg";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function svgEl(tag: string, attrs: Record<string, string | number>) {
    const node = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
}

let uid = 0;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = () => !matchMedia("(min-width: 40rem)").matches;
const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * A picture in its box: the site's one file, or a <picture> with its sources.
 * Marked for the image package — with it on the site, grey until loaded. `put`
 * runs once the site has said which picture it is.
 */
function picture(
    className: string,
    image: PromoImage | Promise<PromoImage>,
    alt = "",
    { lazy = false, put }: { lazy?: boolean; put?: (width?: number, height?: number) => void } = {},
) {
    const group = el("div", `pg-imageGroup ${className}`);
    group.setAttribute("data-pg-image-frame", "");
    const img = el("img");
    img.alt = alt;
    img.setAttribute("data-pg-image", "");
    const show = (given: PromoImage) => {
        const p = typeof given === "string" ? { src: given } : given;
        if (lazy) img.loading = "lazy";
        if (p.width) img.width = p.width;
        if (p.height) img.height = p.height;
        if (p.sizes) img.sizes = p.sizes;
        // In its <picture> before it has a file: only the one chosen is fetched.
        if (p.sources?.length) {
            const box = el("picture");
            for (const { srcset, type, sizes, media } of p.sources) {
                const source = el("source");
                if (type) source.type = type;
                if (media) source.media = media;
                if (sizes) source.sizes = sizes;
                source.srcset = srcset;
                box.append(source);
            }
            box.append(img);
            group.prepend(box);
        } else group.prepend(img);
        if (p.srcset) img.srcset = p.srcset;
        img.src = p.src;
        put?.(p.width, p.height);
    };
    if (image instanceof Promise) image.then(show).catch((err) => console.error(err));
    else show(image);
    return { group, img };
}

function field(f: PromoField, id: string) {
    const input = el("input", "pg-promo-input");
    input.id = id;
    input.name = f.name;
    input.type = f.type ?? "text";
    input.required = f.required !== false;
    input.placeholder = f.placeholder ?? f.label;
    input.setAttribute("aria-label", f.label);
    if (f.pattern) input.pattern = f.pattern;
    input.autocomplete = (f.autocomplete ?? (f.type === "email" ? "email" : f.type === "tel" ? "tel" : f.name === "name" ? "name" : "on")) as AutoFill;
    if (f.type === "tel") input.inputMode = "tel";
    return input;
}

function consent(c: PromoConsent) {
    const label = el("label", "pg-promo-consent");
    const box = el("input");
    box.type = "checkbox";
    box.name = c.name;
    box.required = !!c.required;
    const text = el("span");
    text.innerHTML = c.html;
    label.append(box, text);
    return label;
}

function copyText(text: string, from: HTMLElement): Promise<void> {
    // Without the clipboard API, or refused it (an http page, an old
    // browser, a frame without the permission): select it and copy.
    const select = () => {
        const range = document.createRange();
        range.selectNodeContents(from);
        const selection = getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        document.execCommand("copy");
    };
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).catch(select);
    select();
    return Promise.resolve();
}

// A Copy button for a code: "Copied" for a moment once it is.
function copyButton(code: string, value: HTMLElement, className: string, L: Labels) {
    const copy = el("button", className, L.copy);
    copy.type = "button";
    let timer = 0;
    copy.addEventListener("click", () => {
        copyText(code, value).then(() => {
            copy.textContent = L.copied;
            copy.setAttribute("data-pg-promo-copied", "");
            clearTimeout(timer);
            timer = window.setTimeout(() => {
                copy.textContent = L.copy;
                copy.removeAttribute("data-pg-promo-copied");
            }, 2000);
        });
    });
    return copy;
}

// --- The window every format shares: the dialog, the form, the result. ---

type Window = {
    dialog: HTMLDialogElement;
    panel: HTMLDivElement;
    body: HTMLDivElement;
    title: HTMLHeadingElement;
    text: HTMLParagraphElement;
    form: HTMLFormElement;
    key: string;
    /** The remembered result, then the new one. */
    result: () => PromoResult | null;
    /** Sets the shape for the screen; again on every resize. */
    shape: (after?: () => void) => void;
    /** Stays above the result once it shows — the scratched card. */
    lead: (node: HTMLElement | null) => void;
    /** Keeps the result and shows it. */
    finish: (r: PromoResult) => void;
    /** Sends the form to `ask`; `land` runs before the result shows. */
    onSubmit: (ask: (values: PromoValues) => PromoResult | Promise<PromoResult>, land?: (r: PromoResult) => Promise<void> | void) => void;
    open: () => PromoHandle;
};

function promoWindow(kind: string, layout: string, o: PromoOptions, L: Labels, idle: string, working: string): Window {
    const key = `pg-promo-${++uid}`;

    document.querySelectorAll<HTMLDialogElement>("dialog.pg-promo[open]").forEach((d) => d.close());

    const dialog = el("dialog", `pg-promo pg-promo-${kind}`);
    dialog.setAttribute("data-pg-promo-layout", layout);
    dialog.setAttribute("aria-labelledby", `${key}-title`);
    // Lenis leaves the window's own scrolling alone.
    dialog.setAttribute("data-lenis-prevent", "");

    const panel = el("div", "pg-promo-panel");
    const close = el("button", "pg-promo-close");
    close.type = "button";
    close.setAttribute("aria-label", L.close);
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

    const body = el("div", "pg-promo-body");
    const title = el("h2", "pg-promo-title", o.title ?? "");
    title.id = `${key}-title`;
    const text = el("p", "pg-promo-text", o.text ?? "");
    if (!o.text) text.hidden = true;

    const form = el("form", "pg-promo-form");
    (o.fields ?? []).forEach((f, i) => form.append(field(f, `${key}-f${i}`)));
    (o.consents ?? []).forEach((c) => form.append(consent(c)));
    const error = el("p", "pg-promo-error", L.error);
    error.setAttribute("role", "alert");
    error.hidden = true;
    const button = el("button", "pg-promo-button", o.button ?? idle);
    button.type = "submit";
    form.append(error, button);

    body.append(title, text, form);
    panel.append(close);
    dialog.append(panel);

    let result: PromoResult | null = o.id ? getPromoResult(o.id) : null;
    // A prize scratched but not claimed yet is no result.
    if (result?.win && !result.code) result = null;
    let busy = false;
    let above: HTMLElement | null = null;

    let resized: () => void = () => {};
    function shape(after?: () => void) {
        resized = () => {
            dialog.setAttribute("data-pg-promo-shape", narrow() ? "sheet" : layout);
            if (!busy) after?.();
        };
        resized();
    }
    const onResize = () => resized();
    addEventListener("resize", onResize);

    function showResult(r: PromoResult) {
        dialog.setAttribute("data-pg-promo-state", "result");
        const box = el("div", "pg-promo-result");
        box.setAttribute("role", "status");
        const h = el("h2", "pg-promo-title", r.title);
        h.id = `${key}-title`;
        box.append(h);
        if (r.text) box.append(el("p", "pg-promo-text", r.text));
        let first: HTMLElement | null = null;
        if (r.code) {
            const ticket = el("div", "pg-promo-code");
            const value = el("span", "pg-promo-code-value", r.code);
            ticket.append(value);
            const copy = copyButton(r.code, value, "pg-promo-button", L);
            box.append(ticket, copy);
            first = copy;
        }
        const go = el("button", r.code ? "pg-promo-link" : "pg-promo-button", L.continue);
        go.type = "button";
        go.addEventListener("click", () => dialog.close());
        box.append(go);
        body.replaceChildren(...(above ? [above] : []), box);
        (first ?? go).focus();
    }

    function onSubmit(ask: (values: PromoValues) => PromoResult | Promise<PromoResult>, land?: (r: PromoResult) => Promise<void> | void) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (busy) return;
            const values: PromoValues = {};
            for (const input of form.querySelectorAll("input")) values[input.name] = input.type === "checkbox" ? input.checked : input.value.trim();
            busy = true;
            error.hidden = true;
            button.disabled = true;
            button.textContent = working;
            dialog.setAttribute("data-pg-promo-state", "working");
            let r: PromoResult;
            try {
                r = await ask(values);
            } catch (err) {
                console.error(err);
                busy = false;
                button.disabled = false;
                button.textContent = o.button ?? idle;
                dialog.removeAttribute("data-pg-promo-state");
                error.hidden = false;
                return;
            }
            await land?.(r);
            busy = false;
            finish(r);
        });
    }

    function finish(r: PromoResult) {
        result = r;
        if (o.id) remember(o.id, r);
        showResult(r);
        o.onResult?.(r);
    }

    function open(): PromoHandle {
        close.addEventListener("click", () => dialog.close());
        // A click on the backdrop lands on the dialog itself.
        dialog.addEventListener("click", (e) => {
            if (e.target === dialog) dialog.close();
        });
        dialog.addEventListener(
            "close",
            () => {
                removeEventListener("resize", onResize);
                if (!result) closed(o.id);
                o.onClose?.(result);
                // Gone once it has faded out.
                setTimeout(() => dialog.remove(), 500);
            },
            { once: true },
        );
        document.body.append(dialog);
        dialog.showModal();
        shown(o.id);
        if (result) showResult(result);
        else (form.querySelector("input") as HTMLElement | null)?.focus();
        return { dialog, close: () => dialog.close() };
    }

    return { dialog, panel, body, title, text, form, key, result: () => result, shape, lead: (n) => (above = n), finish, onSubmit, open };
}

// --- The wheel. ---

// Drawn once: slice 0 centred on 0° (three o'clock), the rest clockwise.
// It turns as a whole; the pointer and the hub stay still.
function drawWheel(segments: WheelSegment[]) {
    const n = segments.length;
    const step = 360 / n;
    const r = 96;
    const svg = svgEl("svg", { viewBox: "-100 -100 200 200", class: "pg-promo-wheel-svg", "aria-hidden": "true" });
    svg.append(svgEl("circle", { r: 100, class: "pg-promo-wheel-rim" }));
    // A label as large as the slice lets it be: its width at 60% of the radius.
    const size = Math.min(13, 2 * 0.6 * r * Math.sin(Math.PI / n) * 0.45);
    const rad = (d: number) => (d * Math.PI) / 180;
    segments.forEach((s, i) => {
        const c = i * step;
        const a0 = rad(c - step / 2);
        const a1 = rad(c + step / 2);
        const slice = svgEl("path", {
            d: `M0 0L${r * Math.cos(a0)} ${r * Math.sin(a0)}A${r} ${r} 0 ${step > 180 ? 1 : 0} 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)}Z`,
            class: "pg-promo-wheel-slice",
            "data-pg-promo-slice": s.id,
            // Two colours in turn; with an odd count the last gets a third,
            // so no two neighbours match.
            "data-pg-promo-tone": n % 2 && i === n - 1 && n > 1 ? "c" : i % 2 ? "b" : "a",
        });
        if (s.color) (slice as SVGElement).style.fill = s.color;
        const label = svgEl("text", {
            class: "pg-promo-wheel-label",
            "data-pg-promo-tone": slice.getAttribute("data-pg-promo-tone")!,
            transform: `rotate(${c}) translate(${r * 0.6} 0)`,
            "text-anchor": "middle",
            "dominant-baseline": "central",
            "font-size": size.toFixed(2),
        });
        if (s.ink) (label as SVGElement).style.fill = s.ink;
        const lines = s.label.split("\n");
        lines.forEach((line, j) => {
            const t = svgEl("tspan", { x: 0, dy: j ? "1.1em" : `${-(lines.length - 1) * 0.55}em` });
            t.textContent = line;
            label.append(t);
        });
        svg.append(slice, label);
    });
    // Pegs on the rim, between the slices.
    for (let i = 0; i < n; i++) {
        const a = rad(i * step + step / 2);
        svg.append(svgEl("circle", { cx: 98 * Math.cos(a), cy: 98 * Math.sin(a), r: 1.6, class: "pg-promo-wheel-peg" }));
    }
    return svg;
}

/** Opens a wheel; a window already open closes first. */
export function openWheel(options: WheelOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const segments = options.segments;
    const layout = options.layout ?? "side";
    const step = 360 / segments.length;
    const w = promoWindow("wheel", layout, options, L, L.spin, L.spinning);

    // The wheel: the disc turns; the pointer and the hub stay where they are.
    const stage = el("div", "pg-promo-wheel-stage");
    const wheel = el("div", "pg-promo-wheel-disc");
    wheel.setAttribute("role", "img");
    wheel.setAttribute("aria-label", segments.map((s) => s.label.replace(/\n/g, " ")).join(", "));
    const svg = drawWheel(segments);
    const pointer = el("span", "pg-promo-wheel-pointer");
    const hub = el("span", "pg-promo-wheel-hub");
    if (options.logo) {
        const group = el("span", "pg-imageGroup pg-promo-wheel-logo");
        const img = el("img");
        img.src = options.logo;
        img.alt = "";
        group.append(img);
        hub.append(group);
    }
    wheel.append(svg, pointer, hub);
    stage.append(wheel);
    w.panel.append(stage, w.body);

    let rotation = 0;
    let won = -1;

    // Where the pointer is, in degrees — 0 three o'clock, -90 the top — as
    // the stylesheet says for the shape on screen.
    const pointerAngle = () => parseFloat(getComputedStyle(w.dialog).getPropertyValue("--pg-promo-wheel-pointer")) || 0;

    // The rotation that brings slice i under the pointer, past `from` by
    // whole turns, a little off the slice's middle as a real wheel would be.
    function landing(i: number, from: number, turns: number, jitter: number) {
        return from + turns * 360 + mod(pointerAngle() - i * step + jitter - from, 360);
    }

    function turn(to: number, ms: number) {
        rotation = to;
        svg.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.12, 0.8, 0.16, 1)` : "none";
        svg.style.transform = `rotate(${to}deg)`;
        if (!ms) return Promise.resolve();
        return new Promise<void>((done) => {
            const end = () => done();
            svg.addEventListener("transitionend", end, { once: true });
            setTimeout(end, ms + 150);
        });
    }

    function mark(i: number) {
        won = i;
        svg.querySelectorAll("[data-pg-promo-won]").forEach((s) => s.removeAttribute("data-pg-promo-won"));
        svg.querySelector(`.pg-promo-wheel-slice:nth-of-type(${i + 1})`)?.setAttribute("data-pg-promo-won", "");
    }

    // The shape follows the screen, and the pointer with it: the prize
    // stays under the pointer.
    w.shape(() => {
        if (won >= 0) turn(landing(won, 0, 0, 0), 0);
    });

    w.onSubmit(options.spin, async (r) => {
        const i = Math.max(0, segments.findIndex((s) => s.id === r.segment));
        const fast = reduced();
        const ms = fast ? 600 : options.duration ?? 5000;
        await turn(landing(i, rotation, fast ? 1 : 6, (Math.random() - 0.5) * step * 0.6), ms);
        mark(i);
    });

    const handle = w.open();
    // Opened before: the wheel where it stopped, and the code it gave.
    const before = w.result();
    if (before) {
        const i = segments.findIndex((s) => s.id === before.segment);
        if (i >= 0) {
            mark(i);
            turn(landing(i, 0, 0, 0), 0);
        }
    }
    return handle;
}

// --- The sign-up code. ---

/** Opens a sign-up form that gives a code; a window already open closes first. */
export function openSignup(options: SignupOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const layout = options.layout ?? "modal";
    const fields = options.fields ?? [{ name: "email", label: L.email, type: "email" as const }];
    const w = promoWindow("signup", layout, { ...options, fields }, L, L.claim, L.claiming);

    if (options.image) {
        w.panel.append(picture("pg-promo-signup-image", options.image, options.imageAlt).group);
        w.dialog.setAttribute("data-pg-promo-image", "");
    }
    if (options.offer) w.body.prepend(el("p", "pg-promo-offer", options.offer));
    if (options.decline) {
        const no = el("button", "pg-promo-link", options.decline);
        no.type = "button";
        no.addEventListener("click", () => w.dialog.close());
        w.form.append(no);
    }
    w.panel.append(w.body);

    w.shape();
    w.onSubmit(options.submit);
    return w.open();
}

// --- The scratch card. ---

// A layer to wipe off with a finger or the mouse: a canvas over `under`,
// painted by `paint`. How much is gone is kept on a grid of cells the brush
// has passed — no reading the canvas back, so a picture from another
// origin can be painted too. Once `clear` of it is gone, the rest fades.
function wipe(under: HTMLElement, className: string, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, clear: number, done: () => void) {
    const canvas = el("canvas", className);
    canvas.setAttribute("aria-hidden", "true");
    under.append(canvas);
    const ctx = canvas.getContext("2d")!;
    let w = 0;
    let h = 0;
    let gone = false;
    const cols = 16;
    let rows = 8;
    let cells = new Uint8Array(cols * rows);
    let marked = 0;

    function size() {
        const box = under.getBoundingClientRect();
        const dpr = devicePixelRatio || 1;
        w = box.width;
        h = box.height;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        rows = Math.max(4, Math.round((cols * h) / Math.max(1, w)));
        cells = new Uint8Array(cols * rows);
        marked = 0;
        ctx.globalCompositeOperation = "source-over";
        paint(ctx, w, h);
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
    }

    function off() {
        if (gone) return;
        gone = true;
        canvas.setAttribute("data-pg-promo-cleared", "");
        done();
    }

    const brush = () => Math.max(12, Math.min(w, h) * 0.16);
    // The cells under the brush, along the stroke.
    function mark(x: number, y: number) {
        const r = brush();
        const cw = w / cols;
        const ch = h / rows;
        for (let row = Math.max(0, Math.floor((y - r) / ch)); row <= Math.min(rows - 1, Math.floor((y + r) / ch)); row++) {
            for (let col = Math.max(0, Math.floor((x - r) / cw)); col <= Math.min(cols - 1, Math.floor((x + r) / cw)); col++) {
                const i = row * cols + col;
                if (cells[i] || Math.hypot((col + 0.5) * cw - x, (row + 0.5) * ch - y) > r) continue;
                cells[i] = 1;
                marked++;
            }
        }
    }

    let last: { x: number; y: number } | null = null;
    const at = (e: PointerEvent) => {
        const box = canvas.getBoundingClientRect();
        return { x: ((e.clientX - box.left) / box.width) * w, y: ((e.clientY - box.top) / box.height) * h };
    };
    function stroke(from: { x: number; y: number }, to: { x: number; y: number }) {
        const r = brush();
        ctx.lineWidth = r * 2;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x + 0.01, to.y);
        ctx.stroke();
        const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (r / 2)));
        for (let i = 0; i <= steps; i++) mark(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
        if (!gone && marked / cells.length >= clear) off();
    }
    canvas.addEventListener("pointerdown", (e) => {
        if (gone) return;
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        last = at(e);
        stroke(last, last);
    });
    canvas.addEventListener("pointermove", (e) => {
        if (!last || gone) return;
        const p = at(e);
        stroke(last, p);
        last = p;
    });
    const up = () => {
        last = null;
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    size();
    return { off, repaint: size };
}

// Words on a layer, broken into lines that fit.
function hintText(ctx: CanvasRenderingContext2D, hint: string, w: number, h: number, font: string) {
    ctx.font = `700 ${Math.max(11, Math.min(17, w / 11))}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines: string[] = [];
    for (const word of hint.split(/\s+/)) {
        const line = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
        if (lines.length && ctx.measureText(line).width <= w - 16) lines[lines.length - 1] = line;
        else lines.push(word);
    }
    const size = parseFloat(ctx.font.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? "14") * 1.25;
    lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size, w - 16));
}

// The scratch card's foil: silver, a little glitter, the hint on it.
function foil(tile: HTMLElement, hint: string, clear: number, done: () => void) {
    return wipe(
        tile,
        "pg-promo-scratch-foil",
        (ctx, w, h) => {
            const css = getComputedStyle(tile);
            const prop = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
            const a = prop("--pg-promo-foil", "#b4b4bd");
            const shine = ctx.createLinearGradient(0, 0, w, h);
            shine.addColorStop(0, a);
            shine.addColorStop(0.5, prop("--pg-promo-foil-shine", "#ececf1"));
            shine.addColorStop(1, a);
            ctx.fillStyle = shine;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "rgb(255 255 255 / 0.35)";
            for (let i = 0; i < (w * h) / 220; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
            ctx.fillStyle = prop("--pg-promo-foil-ink", "#52525b");
            hintText(ctx, hint, w, h, css.fontFamily || "sans-serif");
        },
        clear,
        done,
    );
}

// Fogged glass over a picture: the picture blurred under a haze, drops on
// it, the hint in the middle. Wiped, the sharp picture shows through.
function fog(group: HTMLElement, img: HTMLImageElement, hint: string, done: () => void) {
    const blur = "filter" in CanvasRenderingContext2D.prototype;
    const layer = wipe(
        group,
        "pg-promo-fog",
        (ctx, w, h) => {
            const css = getComputedStyle(group);
            if (img.naturalWidth) {
                // Cover, as the picture itself does.
                const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
                const iw = img.naturalWidth * k;
                const ih = img.naturalHeight * k;
                if (blur) ctx.filter = "blur(14px)";
                ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
                ctx.filter = "none";
            }
            ctx.fillStyle = css.getPropertyValue("--pg-promo-fog").trim() || (blur ? "rgb(255 255 255 / 0.4)" : "rgb(255 255 255 / 0.75)");
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "rgb(255 255 255 / 0.35)";
            for (let i = 0; i < (w * h) / 900; i++) {
                ctx.beginPath();
                ctx.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 2.2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = css.getPropertyValue("--pg-promo-fog-ink").trim() || "#3f3f46";
            hintText(ctx, hint, w, h, css.fontFamily || "sans-serif");
        },
        0.55,
        done,
    );
    return layer;
}

// The card: its tiles empty until the site says what is under the foil.
function scratchCard(n: number) {
    const card = el("div", "pg-promo-scratch-card");
    card.style.setProperty("--pg-promo-scratch-tiles", String(n));
    if (n > 1) card.setAttribute("data-pg-promo-tiles", "");
    const prizes = Array.from({ length: n }, () => {
        const tile = el("div", "pg-promo-scratch-tile");
        const prize = el("span", "pg-promo-scratch-prize");
        tile.append(prize);
        card.append(tile);
        return prize;
    });
    function paint(reveal: string[], winning: boolean) {
        prizes.forEach((prize, i) => (prize.textContent = reveal[i] ?? ""));
        card.toggleAttribute("data-pg-promo-match", winning);
    }
    return { card, tiles: prizes.map((p) => p.parentElement as HTMLElement), paint };
}

// --- The games' order: play first; a win with a form asks for the
// details, then `claim` gives the code. A loss asks for nothing. ---

type GameOptions = PromoOptions & {
    claim?: (values: PromoValues, prize: PromoResult) => PromoResult | Promise<PromoResult>;
};

const won = (r: PromoResult) => r.win ?? !!r.code;

function game(w: Window, o: GameOptions, L: Labels) {
    const asks = !!(o.fields?.length || o.consents?.length);
    let prize: PromoResult | null = null;
    w.onSubmit(async (values) => {
        const r = o.claim ? await o.claim(values, prize!) : prize!;
        // Kept with what the game showed, to show it again.
        return { reveal: prize!.reveal, picked: prize!.picked, ...r, win: undefined };
    });

    // A win, with a form: the prize's words, the game above, the form under it.
    function ask(card: HTMLElement) {
        w.title.textContent = prize!.title;
        w.text.textContent = prize!.text ?? "";
        w.text.hidden = !prize!.text;
        w.form.before(card);
        w.lead(card);
        w.dialog.removeAttribute("data-pg-promo-state");
        (w.form.querySelector("input") as HTMLElement | null)?.focus();
    }

    const before = o.id ? getPromoResult(o.id) : null;
    const pending = !!before?.win && !before.code;
    return {
        /** Played before: the result — or a prize waiting for its form. */
        kept: before && (asks || !pending) ? before : null,
        /** Shows the game as it was left, the code or the form under it. */
        resume(card: HTMLElement) {
            w.lead(card);
            if (pending) {
                prize = before;
                ask(card);
            }
        },
        /**
         * The stage in place of the form. `get` asks the site for the prize,
         * `got` lays it under the game; once the game says `done`, `shown`
         * lets it be seen and, a moment later, the form or the result.
         */
        play(stage: HTMLElement, card: HTMLElement, get: () => PromoResult | Promise<PromoResult>, got: (r: PromoResult) => void, shown: (r: PromoResult) => void) {
            const error = el("p", "pg-promo-error", L.error);
            error.setAttribute("role", "alert");
            const again = el("button", "pg-promo-button", L.retry);
            again.type = "button";
            stage.append(error, again);
            w.form.replaceWith(stage);

            let finished = false;
            let settled = false;
            function settle() {
                if (!finished || !prize || settled) return;
                settled = true;
                const r = prize;
                shown(r);
                setTimeout(() => {
                    if (asks && won(r)) {
                        if (o.id) remember(o.id, { ...r, win: true });
                        stage.replaceWith(w.form);
                        ask(card);
                    } else {
                        w.lead(card);
                        w.finish(r);
                    }
                }, reduced() ? 150 : 700);
            }
            function load() {
                error.hidden = true;
                again.hidden = true;
                w.dialog.setAttribute("data-pg-promo-state", "working");
                Promise.resolve()
                    .then(get)
                    .then(
                        (r) => {
                            prize = r;
                            got(r);
                            settle();
                        },
                        (err) => {
                            console.error(err);
                            w.dialog.removeAttribute("data-pg-promo-state");
                            error.hidden = false;
                            again.hidden = false;
                        },
                    );
            }
            again.addEventListener("click", load);
            return {
                load,
                done() {
                    finished = true;
                    settle();
                },
            };
        },
    };
}

/**
 * Opens a scratch card; a window already open closes first. The card comes
 * first: scratched, a win asks for the form's details, then gives the code.
 */
export function openScratch(options: ScratchOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const layout = options.layout ?? "modal";
    const n = Math.max(1, Math.round(options.tiles ?? 1));
    const w = promoWindow("scratch", layout, options, L, L.claim, L.claiming);
    w.panel.append(w.body);
    w.shape();
    const g = game(w, options, L);

    const under = (r: PromoResult) => {
        const r0 = r.reveal ?? r.title;
        return Array.isArray(r0) ? r0.slice(0, n).concat(Array(Math.max(0, n - r0.length)).fill(r0[0] ?? "")) : Array(n).fill(r0);
    };

    // Scratched before: the card as it was left.
    if (g.kept) {
        const { card, paint } = scratchCard(n);
        paint(under(g.kept), won(g.kept));
        g.resume(card);
        return w.open();
    }

    const { card, tiles, paint } = scratchCard(n);
    const all = el("button", "pg-promo-link", L.revealAll);
    all.type = "button";
    const stage = el("div", "pg-promo-scratch-stage");
    stage.append(card, all);
    // Under the foil, nothing to read out until it is off.
    card.setAttribute("aria-hidden", "true");
    const round = g.play(
        stage,
        card,
        options.scratch,
        (r) => {
            paint(under(r), false);
            w.dialog.setAttribute("data-pg-promo-state", "scratching");
        },
        (r) => {
            card.removeAttribute("aria-hidden");
            // Three alike light up only once they can be seen.
            paint(under(r), won(r));
            all.remove();
        },
    );

    const handle = w.open();
    let left = tiles.length;
    const foils = tiles.map((tile) =>
        foil(tile, L.scratch, options.clear ?? 0.5, () => {
            if (--left) return;
            round.done();
        }),
    );
    all.addEventListener("click", () => foils.forEach((f) => f.off()));
    round.load();
    return handle;
}

// --- Gift boxes: pick one of three; it opens on the prize, the others on
// what they held. The site decides what is in them. ---

// A box drawn as one: the lid a group of its own, to lift.
const GIFT_BOX =
    '<svg viewBox="0 0 100 100" aria-hidden="true"><g class="pg-promo-gift-base"><rect x="14" y="42" width="72" height="50" rx="4" class="pg-promo-gift-paper"/><rect x="45" y="42" width="10" height="50" class="pg-promo-gift-ribbon"/></g>' +
    '<g class="pg-promo-gift-lid"><rect x="8" y="28" width="84" height="16" rx="4" class="pg-promo-gift-paper"/><rect x="45" y="28" width="10" height="16" class="pg-promo-gift-ribbon"/>' +
    '<path d="M50 28C40 10 22 14 28 24C32 30 44 29 50 28C56 29 68 30 72 24C78 14 60 10 50 28Z" class="pg-promo-gift-ribbon"/></g></svg>';

function giftRow(n: number) {
    const row = el("div", "pg-promo-gifts-row");
    row.style.setProperty("--pg-promo-gifts", String(n));
    const boxes = Array.from({ length: n }, () => {
        const box = el("button", "pg-promo-gift");
        box.type = "button";
        box.innerHTML = GIFT_BOX;
        const prize = el("span", "pg-promo-gift-prize");
        box.append(prize);
        row.append(box);
        return { box, prize };
    });
    // The chosen one on its prize, the others on theirs.
    function open(chosen: number, reveal: string[]) {
        let k = 1;
        boxes.forEach(({ box, prize }, i) => {
            const text = i === chosen ? reveal[0] : reveal[k++];
            box.disabled = true;
            if (i === chosen) box.setAttribute("data-pg-promo-chosen", "");
            if (text == null) return;
            prize.textContent = text;
            box.setAttribute("data-pg-promo-opened", "");
        });
    }
    return { row, boxes, open };
}

/**
 * Opens gift boxes; a window already open closes first. A box picked opens
 * on its prize; a win asks for the form's details, then gives the code.
 */
export function openGifts(options: GiftOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const layout = options.layout ?? "modal";
    const n = Math.max(2, Math.round(options.boxes ?? 3));
    const w = promoWindow("gifts", layout, options, L, L.claim, L.claiming);
    w.panel.append(w.body);
    w.shape();
    const g = game(w, options, L);
    const list = (r: PromoResult) => {
        const r0 = r.reveal ?? r.title;
        return Array.isArray(r0) ? r0 : [r0];
    };

    // Opened before: the boxes as they were left.
    if (g.kept) {
        const { row, open } = giftRow(n);
        open(Math.min(n - 1, g.kept.picked ?? 0), list(g.kept));
        g.resume(row);
        return w.open();
    }

    const { row, boxes, open } = giftRow(n);
    const hint = el("p", "pg-promo-gifts-hint", L.pick);
    const stage = el("div", "pg-promo-gifts-stage");
    stage.append(row, hint);
    let chosen = -1;
    const round = g.play(
        stage,
        row,
        options.open,
        () => w.dialog.setAttribute("data-pg-promo-state", "picking"),
        (r) => {
            // Which box, kept with the prize to show it again.
            r.picked = chosen;
            open(chosen, list(r));
            hint.remove();
        },
    );
    boxes.forEach(({ box }, i) =>
        box.addEventListener("click", () => {
            if (chosen > -1 || w.dialog.getAttribute("data-pg-promo-state") !== "picking") return;
            chosen = i;
            box.setAttribute("data-pg-promo-chosen", "");
            setTimeout(() => round.done(), reduced() ? 0 : 450);
        }),
    );
    const handle = w.open();
    round.load();
    return handle;
}

// --- Memory cards: turn two, find a pair — the pair is the prize. The site
// picks it; the cards take their faces as they turn, so the first pair is
// always the prize and the first turn never one. The other campaigns show
// once each, the prize as often as it must: a pair of anything else never
// comes up. Cards not turned stay face down at the end. ---

function memoryBoard(n: number, L: Labels) {
    const board = el("div", "pg-promo-memory-board");
    board.style.setProperty("--pg-promo-memory-cols", String(n <= 4 ? n : Math.ceil((n * 2) / 3)));
    const cards = Array.from({ length: n * 2 }, (_, i) => {
        const card = el("button", "pg-promo-memory-card");
        card.type = "button";
        card.setAttribute("aria-label", L.card.replace("{n}", String(i + 1)));
        const inner = el("span", "pg-promo-memory-inner");
        const back = el("span", "pg-promo-memory-back", "?");
        back.setAttribute("aria-hidden", "true");
        const face = el("span", "pg-promo-memory-face");
        inner.append(back, face);
        card.append(inner);
        board.append(card);
        return { card, face };
    });
    function turn(i: number, text: string | null) {
        const { card, face } = cards[i];
        if (text != null) face.textContent = text;
        card.toggleAttribute("data-pg-promo-turned", text != null);
        card.setAttribute("aria-label", text ?? L.card.replace("{n}", String(i + 1)));
    }
    // As it was left: the pair face up, the rest face down.
    function paint(faces: string[]) {
        faces.forEach((text, i) => {
            if (!text || !cards[i]) return;
            turn(i, text);
            cards[i].card.setAttribute("data-pg-promo-pair", "");
        });
        cards.forEach(({ card }) => (card.disabled = true));
    }
    return { board, cards, turn, paint };
}

/**
 * Opens memory cards; a window already open closes first. Turned two at a
 * time, a pair wins; a win asks for the form's details, then gives the code.
 */
export function openMemory(options: MemoryOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const layout = options.layout ?? "modal";
    const n = Math.min(6, Math.max(2, Math.round(options.pairs ?? 3)));
    const w = promoWindow("memory", layout, options, L, L.claim, L.claiming);
    w.panel.append(w.body);
    w.shape();
    const g = game(w, options, L);

    // Played before: the pair face up, as it was left.
    if (g.kept) {
        const { board, paint } = memoryBoard(n, L);
        const kept = g.kept.reveal;
        paint(Array.isArray(kept) ? kept : []);
        g.resume(board);
        return w.open();
    }

    const { board, cards, turn } = memoryBoard(n, L);
    const hint = el("p", "pg-promo-gifts-hint", L.pairs);
    const stage = el("div", "pg-promo-memory-stage");
    stage.append(board, hint);

    // The faces, given as the cards turn: 0 the prize, then the others.
    let labels: string[] = [];
    const faces: number[] = cards.map(() => -1);
    const used = new Map<number, number>();
    let round = 1;
    let first = -1;
    let busy = false;
    let pair: number[] = [];

    function faceFor(): number {
        const shown = (k: number) => used.get(k) ?? 0;
        const fresh = labels.map((_, k) => k).filter((k) => k > 0 && !shown(k));
        const firstFace = first > -1 ? faces[first] : -1;
        // The second card of a turn, after the prize: the pair — not on the first turn.
        if (firstFace === 0 && round > 1) return 0;
        // The first card of a later turn, the prize not shown yet: the prize.
        if (firstFace < 0 && round > 1 && !shown(0)) return 0;
        if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
        // Nothing else left to show once: the prize again — never a second
        // of the others, so no other pair can be made. (On the first turn
        // the first card is never the prize: there is always another.)
        return 0;
    }

    const play = g.play(
        stage,
        board,
        options.open,
        (r) => {
            const r0 = r.reveal ?? r.title;
            // One campaign a pair: the prize and n - 1 others.
            labels = (Array.isArray(r0) ? r0 : [r0]).map(String).slice(0, n);
            if (labels.length < 2) labels.push("");
            w.dialog.setAttribute("data-pg-promo-state", "playing");
        },
        (r) => {
            // Kept: the pair where it was, the others not known.
            r.reveal = faces.map((f, i) => (pair.includes(i) ? labels[f] : ""));
            pair.forEach((i) => cards[i].card.setAttribute("data-pg-promo-pair", ""));
            cards.forEach(({ card }) => (card.disabled = true));
            hint.remove();
        },
    );

    cards.forEach(({ card }, i) =>
        card.addEventListener("click", () => {
            if (busy || i === first || card.hasAttribute("data-pg-promo-turned")) return;
            if (w.dialog.getAttribute("data-pg-promo-state") !== "playing") return;
            if (faces[i] < 0) {
                faces[i] = faceFor();
                used.set(faces[i], (used.get(faces[i]) ?? 0) + 1);
            }
            turn(i, labels[faces[i]]);
            if (first < 0) {
                first = i;
                return;
            }
            const a = first;
            first = -1;
            if (faces[a] === faces[i]) {
                pair = [a, i];
                busy = true;
                setTimeout(() => play.done(), reduced() ? 0 : 450);
                return;
            }
            // No pair: both turn back after a look.
            busy = true;
            round++;
            setTimeout(() => {
                turn(a, null);
                turn(i, null);
                busy = false;
            }, reduced() ? 600 : 1000);
        }),
    );
    const handle = w.open();
    play.load();
    return handle;
}

// --- The announcement: a picture, a few words, a code or a button — news,
// a sale, a word of trust. The picture can come fogged, to wipe clear. ---

/** Opens an announcement; a window already open closes first. */
export function openNotice(options: NoticeOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const w = promoWindow("notice", options.layout ?? "modal", { id: options.id, title: options.title, text: options.text, onClose: options.onClose }, L, L.continue, L.continue);

    if (options.image) {
        const { image, imageRatio: ratio } = options;
        const { group, img } = picture("pg-promo-notice-image", image, options.imageAlt, {
            // Its own shape: from the size given, or once the file is here.
            put: (width, height) => {
                if (ratio === "auto" && width && height) queueMicrotask(() => shape(width, height));
            },
        });
        const own = () => {
            // A size given is exact; the file's may be rounded, chosen for the screen.
            const given = img.hasAttribute("width") && img.hasAttribute("height");
            if (!given) shape(img.naturalWidth, img.naturalHeight);
        };
        w.panel.append(group);
        w.dialog.setAttribute("data-pg-promo-image", "");
        // Its box takes the shape; the picture fills it.
        // A tall or square one stands beside the words in a modal.
        const shape = (w0: number, h0: number) => {
            if (!w0 || !h0) return;
            group.style.setProperty("--pg-promo-notice-ratio", `${w0} / ${h0}`);
            w.dialog.toggleAttribute("data-pg-promo-tall", w0 <= h0);
        };
        if (ratio === "auto") {
            if (img.naturalWidth) own();
            else img.addEventListener("load", own, { once: true });
        } else if (ratio) {
            const [a, b = 1] = ratio.split("/").map(Number);
            shape(a, b);
        }
        if (options.wipe) {
            // Once the picture is here — not seen before its fog.
            const hint = options.wipe;
            const start = () =>
                requestAnimationFrame(() => {
                    if (img.naturalWidth) fog(group, img, hint, () => group.setAttribute("data-pg-promo-wiped", ""));
                    group.removeAttribute("data-pg-promo-waiting");
                });
            if (img.naturalWidth) start();
            else {
                group.setAttribute("data-pg-promo-waiting", "");
                img.addEventListener("load", start, { once: true });
                img.addEventListener("error", start, { once: true });
            }
        }
    }
    w.panel.append(w.body);
    w.shape();
    if (options.offer) w.body.prepend(el("p", "pg-promo-offer", options.offer));

    const parts: HTMLElement[] = [];
    if (options.code) {
        const ticket = el("div", "pg-promo-code pg-promo-notice-code");
        const value = el("span", "pg-promo-code-value", options.code);
        ticket.append(value, copyButton(options.code, value, "pg-promo-picks-copy", L));
        parts.push(ticket);
    }
    const a = options.action;
    const main = el(a?.href ? "a" : "button", "pg-promo-button", a?.label ?? L.continue);
    if (a?.href) (main as HTMLAnchorElement).href = a.href;
    else (main as HTMLButtonElement).type = "button";
    main.addEventListener("click", () => {
        a?.onClick?.();
        if (!a?.href) w.dialog.close();
    });
    parts.push(main);
    if (a) {
        const stay = el("button", "pg-promo-link", L.continue);
        stay.type = "button";
        stay.addEventListener("click", () => w.dialog.close());
        parts.push(stay);
    }
    const actions = el("div", "pg-promo-notice-actions");
    actions.append(...parts);
    w.form.replaceWith(actions);
    return w.open();
}

// --- The coupon with products: a code for everyone and a few products to
// come back for — the cart left, the back button from an ad. ---

// A product not here yet: its picture, name, price and button in grey, each
// the size of the real one. Marked for the skeleton package too: its shimmer.
function greyPick(adds: boolean) {
    const item = el("li", "pg-promo-pick");
    item.setAttribute("aria-hidden", "true");
    const grey = (className = "", kind = "") => {
        const node = el("span", className);
        node.setAttribute("data-pg-promo-grey", "");
        node.setAttribute("data-pg-skeleton", kind);
        return node;
    };
    const card = el("div", "pg-promo-pick-card");
    const group = el("div", "pg-imageGroup pg-promo-pick-image");
    group.append(grey());
    card.append(group, grey("pg-promo-pick-name", "text"), grey("pg-promo-pick-price", "text"));
    item.append(card);
    if (adds) item.append(grey("pg-promo-pick-wait"));
    return item;
}

/** Opens a coupon with products; a window already open closes first. */
export function openPicks(options: PicksOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const layout = options.layout ?? "modal";
    const w = promoWindow("picks", layout, { id: options.id, title: options.title, text: options.text, onClose: options.onClose }, L, L.continue, L.continue);
    w.panel.append(w.body);
    // A page stays a page on a narrow screen; the others become a sheet.
    w.shape(() => {
        if (layout === "page") w.dialog.setAttribute("data-pg-promo-shape", "page");
    });

    const parts: HTMLElement[] = [];
    if (options.coupon) {
        const coupon = el("div", "pg-promo-picks-coupon");
        if (options.coupon.text) coupon.append(el("p", "pg-promo-picks-coupon-text", options.coupon.text));
        const ticket = el("div", "pg-promo-code");
        const value = el("span", "pg-promo-code-value", options.coupon.code);
        ticket.append(value, copyButton(options.coupon.code, value, "pg-promo-picks-copy", L));
        coupon.append(ticket);
        parts.push(coupon);
    }

    const list = el("ul", "pg-promo-picks-list");
    const columns = (n: number) => list.style.setProperty("--pg-promo-picks-columns", String(Math.min(4, Math.max(1, n))));
    const place = (product: PickProduct, i: number) => {
        const item = el("li", "pg-promo-pick");
        const card = el(product.href ? "a" : "div", "pg-promo-pick-card");
        if (product.href) (card as HTMLAnchorElement).href = product.href;
        if (product.image) {
            const { group } = picture("pg-promo-pick-image", product.image, product.imageAlt, { lazy: true });
            if (product.badge) group.append(el("span", "pg-promo-pick-badge", product.badge));
            card.append(group);
        }
        card.append(el("span", "pg-promo-pick-name", product.name));
        const prices = el("span", "pg-promo-pick-price");
        if (product.was) prices.append(el("s", "pg-promo-pick-was", product.was), " ");
        prices.append(el("strong", undefined, product.price));
        card.append(prices);
        item.append(card);
        if (options.onAdd) {
            const add = el("button", "pg-promo-pick-add", L.add);
            add.type = "button";
            add.addEventListener("click", async () => {
                add.disabled = true;
                try {
                    await options.onAdd!(product, i);
                    add.textContent = L.added;
                    add.setAttribute("data-pg-promo-added", "");
                } catch (err) {
                    console.error(err);
                    add.disabled = false;
                }
            });
            item.append(add);
        }
        return item;
    };
    const fill = (products: PickProduct[]) => {
        columns(products.length);
        list.replaceChildren(...products.map(place));
    };
    if (options.products instanceof Promise) {
        const n = options.placeholders ?? 4;
        columns(n);
        list.append(...Array.from({ length: n }, () => greyPick(!!options.onAdd)));
        list.setAttribute("aria-busy", "true");
        options.products.then(fill).then(
            () => list.removeAttribute("aria-busy"),
            // They did not come: the code is still worth having.
            (err) => {
                console.error(err);
                list.remove();
            },
        );
    } else fill(options.products);
    parts.push(list);

    const actions = el("div", "pg-promo-picks-actions");
    const stay = el("button", "pg-promo-button", options.button ?? L.continue);
    stay.type = "button";
    stay.addEventListener("click", () => w.dialog.close());
    actions.append(stay);
    if (options.leave) {
        const leave = el("button", "pg-promo-link", options.leave.label);
        leave.type = "button";
        const go = options.leave.onClick;
        leave.addEventListener("click", () => {
            w.dialog.close();
            go();
        });
        actions.append(leave);
    }
    parts.push(actions);
    w.form.replaceWith(...parts);
    return w.open();
}

// --- The countdown: the time left to an offer — a campaign's end, the
// same for everyone, or a visitor's own minutes. ---

const countdowns = new Map<string, () => void>();

/** Shows a countdown; a second with the same id takes the first one's place. */
export function showCountdown(options: CountdownOptions): TabHandle {
    const L = { ...LABELS, ...options.labels };
    const id = options.id ?? `countdown-${++uid}`;
    const end =
        options.until != null
            ? new Date(options.until).getTime()
            : (clock(id) ?? clock(id, Date.now() + (options.minutes ?? 15) * 60_000))!;
    countdowns.get(id)?.();

    const box = el("div", "pg-promo-countdown");
    box.setAttribute("data-pg-promo-countdown", options.target ? "inline" : options.place ?? "top");
    const words = el("div", "pg-promo-countdown-words");
    if (options.title) words.append(el("p", "pg-promo-countdown-title", options.title));
    if (options.text) words.append(el("p", "pg-promo-countdown-text", options.text));
    if (words.childNodes.length) box.append(words);

    const timer = el("div", "pg-promo-countdown-clock");
    timer.setAttribute("role", "timer");
    const units = [
        [86_400_000, L.days],
        [3_600_000, L.hours],
        [60_000, L.minutes],
        [1_000, L.seconds],
    ] as const;
    const parts = units.map(([, unit]) => {
        const part = el("span", "pg-promo-countdown-part");
        const value = el("strong", "pg-promo-countdown-value");
        part.append(value, el("small", "pg-promo-countdown-unit", unit));
        timer.append(part);
        return { part, value };
    });
    box.append(timer);

    if (options.code || options.action) {
        const after = el("div", "pg-promo-countdown-after");
        if (options.code) {
            const row = el("div", "pg-promo-countdown-code");
            const value = el("span", "pg-promo-code-value", options.code);
            row.append(value, copyButton(options.code, value, "pg-promo-countdown-copy", L));
            after.append(row);
        }
        if (options.action) {
            const a = options.action;
            const go = el(a.href ? "a" : "button", "pg-promo-countdown-action", a.label);
            if (a.href) (go as HTMLAnchorElement).href = a.href;
            else (go as HTMLButtonElement).type = "button";
            if (a.onClick) go.addEventListener("click", a.onClick);
            after.append(go);
        }
        box.append(after);
    }

    let ticking = 0;
    let gone = false;
    function remove() {
        if (gone) return;
        gone = true;
        clearTimeout(ticking);
        if (countdowns.get(id) === remove) countdowns.delete(id);
        box.setAttribute("data-pg-promo-leaving", "");
        setTimeout(() => box.remove(), options.target || reduced() ? 0 : 450);
    }
    if (!options.target && options.closable !== false) {
        const close = el("button", "pg-promo-countdown-close");
        close.type = "button";
        close.setAttribute("aria-label", L.close);
        close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        close.addEventListener("click", () => {
            remove();
            closed(options.id);
        });
        box.append(close);
    }

    let said = "";
    function tick() {
        if (gone) return;
        let left = Math.max(0, end - Date.now());
        if (!left) {
            options.onEnd?.();
            if (!options.ended) return remove();
            timer.replaceChildren(el("span", "pg-promo-countdown-ended", options.ended));
            box.setAttribute("data-pg-promo-ended", "");
            box.querySelector(".pg-promo-countdown-after")?.remove();
            return;
        }
        // Days only while there are some.
        const days = left >= 86_400_000;
        const spoken: string[] = [];
        units.forEach(([ms, unit], i) => {
            const n = Math.floor(left / ms);
            left -= n * ms;
            parts[i].value.textContent = String(n).padStart(2, "0");
            parts[i].part.hidden = i === 0 && !days;
            if (i < 3 && (n || i > 0)) spoken.push(`${n} ${unit}`);
        });
        // Read out once a minute, not every second.
        const words = spoken.join(" ");
        if (words !== said) timer.setAttribute("aria-label", (said = words));
        ticking = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    }
    tick();

    if (!gone) {
        (options.target ?? document.body).append(box);
        countdowns.set(id, remove);
    }
    return { element: box, remove };
}

// --- The side tab. ---

const tabs = new Map<string, TabHandle>();

/** A tab on the edge of the screen that opens something — a window, mostly. */
export function showTab(options: TabOptions): TabHandle {
    const L = { ...LABELS, ...options.labels };
    const id = options.id ?? `tab-${++uid}`;
    tabs.get(id)?.remove();

    const tab = el("div", "pg-promo-tab");
    tab.setAttribute("data-pg-promo-side", options.side ?? "right");
    tab.setAttribute("data-pg-promo-tab", id);
    if (options.top) tab.style.setProperty("--pg-promo-tab-top", options.top);
    const open = el("button", "pg-promo-tab-open", options.label);
    open.type = "button";
    tab.append(open);

    let gone = false;
    function remove() {
        if (gone) return;
        gone = true;
        if (tabs.get(id) === handle) tabs.delete(id);
        tab.setAttribute("data-pg-promo-leaving", "");
        // Gone once it has slid out.
        setTimeout(() => tab.remove(), reduced() ? 0 : 450);
    }

    open.addEventListener("click", () => {
        if (options.removeOnOpen !== false) remove();
        options.onOpen();
    });
    if (options.closable !== false) {
        const close = el("button", "pg-promo-tab-close");
        close.type = "button";
        close.setAttribute("aria-label", L.close);
        close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        close.addEventListener("click", () => {
            remove();
            closed(options.id);
            options.onDismiss?.();
        });
        tab.append(close);
    }

    document.body.append(tab);
    const handle = { element: tab, remove };
    tabs.set(id, handle);
    return handle;
}

// --- The corner card. ---

// The card on screen for each id: how to take it away.
const corners = new Map<string, () => void>();

/**
 * A small card in a corner of the page — an offer, a product, a word of
 * trust. Not a window: the page stays free under it.
 */
export function showCorner(options: CornerOptions): TabHandle {
    const L = { ...LABELS, ...options.labels };
    const id = options.id ?? `corner-${++uid}`;
    const where = options.corner ?? "bottom-left";
    const key = `pg-promo-${++uid}`;
    corners.get(id)?.();
    tabs.get(id)?.remove();

    const card = el("aside", "pg-promo-corner");
    card.setAttribute("data-pg-promo-corner", where);
    card.setAttribute("aria-labelledby", `${key}-title`);

    const close = el("button", "pg-promo-corner-close");
    close.type = "button";
    close.setAttribute("aria-label", L.close);
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    card.append(close);

    if (options.image) {
        card.append(picture("pg-promo-corner-image", options.image, options.imageAlt).group);
        card.setAttribute("data-pg-promo-image", "");
    }

    const body = el("div", "pg-promo-corner-body");
    if (options.badge) body.append(el("p", "pg-promo-corner-badge", options.badge));
    const title = el("h2", "pg-promo-corner-title", options.title);
    title.id = `${key}-title`;
    body.append(title);
    if (options.text) body.append(el("p", "pg-promo-corner-text", options.text));

    if (options.code) {
        const row = el("div", "pg-promo-corner-code");
        const value = el("span", "pg-promo-code-value", options.code);
        row.append(value, copyButton(options.code, value, "pg-promo-corner-copy", L));
        body.append(row);
    }

    if (options.action) {
        const a = options.action;
        const go = a.href ? el("a", "pg-promo-corner-action", a.label) : el("button", "pg-promo-corner-action", a.label);
        if (go instanceof HTMLAnchorElement) go.href = a.href!;
        else (go as HTMLButtonElement).type = "button";
        if (a.onClick) go.addEventListener("click", a.onClick);
        body.append(go);
    }
    card.append(body);

    let gone = false;
    function remove() {
        if (gone) return;
        gone = true;
        if (corners.get(id) === remove) corners.delete(id);
        card.setAttribute("data-pg-promo-leaving", "");
        setTimeout(() => card.remove(), reduced() ? 0 : 450);
    }
    // Closed by the visitor: gone, or folded into a tab on its side.
    function dismiss() {
        remove();
        closed(options.id);
        options.onClose?.();
        if (options.tab) {
            showTab({
                id,
                label: options.tab,
                side: where.endsWith("right") ? "right" : "left",
                labels: options.labels,
                onOpen: () => showCorner(options),
            });
        }
    }
    close.addEventListener("click", dismiss);
    card.addEventListener("keydown", (e) => {
        if (e.key === "Escape") dismiss();
    });

    document.body.append(card);
    corners.set(id, remove);
    // Takes away whatever this id shows now: the card — brought back from
    // its tab, too — or the tab it folded into.
    return {
        element: card,
        remove: () => {
            corners.get(id)?.();
            tabs.get(id)?.remove();
        },
    };
}

// --- The cart goal bar. ---

const goals = new Map<string, () => void>();

// "{amount} more for {goal}" → text with the amount and the goal in bold.
function fill(template: string, parts: Record<string, string>) {
    const out = document.createDocumentFragment();
    template.split(/(\{\w+\})/).forEach((piece) => {
        const key = piece.match(/^\{(\w+)\}$/)?.[1];
        if (key && key in parts) out.append(el("strong", undefined, parts[key]));
        else if (piece) out.append(piece);
    });
    return out;
}

/**
 * A bar that fills as the cart grows: what is left to free shipping or the
 * next discount, and the goals on the way. Call update(total) whenever the
 * cart changes.
 */
export function showCartGoal(options: GoalOptions): GoalHandle {
    const L = { ...LABELS, ...options.labels };
    const id = options.id ?? `goal-${++uid}`;
    const steps = [...options.steps].sort((a, b) => a.at - b.at);
    const max = steps[steps.length - 1]?.at || 1;
    const money =
        options.format ??
        (options.currency
            ? new Intl.NumberFormat(document.documentElement.lang || undefined, { style: "currency", currency: options.currency, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format
            : (n: number) => n.toLocaleString(document.documentElement.lang || undefined));
    goals.get(id)?.();

    // In the top bar: a message of its own, the words and a thin line.
    const slot = !options.target && options.place === "bar" ? (options.bar ? bars.get(options.bar) : [...bars.values()].pop()) : undefined;
    if (slot) {
        const item = el("p", "pg-promo-bar-goal");
        const words = el("span", "pg-promo-bar-goal-text");
        const line = el("span", "pg-promo-bar-goal-line");
        line.setAttribute("role", "progressbar");
        line.append(el("span", "pg-promo-bar-goal-fill"));
        item.append(words, line);
        const place = slot.add(item);
        let was: number | undefined;
        let reachedAt: number | undefined;
        const paint = (total: number) => {
            const now = steps.filter((step) => total >= step.at).length - 1;
            const next = steps[now + 1];
            // An empty cart: the first goal and where it starts.
            words.replaceChildren(
                total <= 0 && steps[0]
                    ? fill(L.goalStart, { amount: money(steps[0].at), goal: steps[0].label })
                    : next
                      ? fill(L.goalLeft, { amount: money(Math.max(0, next.at - total)), goal: next.label })
                      : fill(L.goalDone, { goal: steps[steps.length - 1]?.label ?? "" }),
            );
            // The line: the way to the next goal, from the last one reached.
            const from = steps[now]?.at ?? 0;
            const part = next ? (total - from) / (next.at - from) : 1;
            item.style.setProperty("--pg-promo-goal-fill", String(Math.min(1, Math.max(0, part))));
            line.setAttribute("aria-valuemin", String(from));
            line.setAttribute("aria-valuemax", String(next?.at ?? max));
            line.setAttribute("aria-valuenow", String(Math.max(0, total)));
            line.setAttribute("aria-valuetext", words.textContent ?? "");
            item.toggleAttribute("data-pg-promo-done", !next);
            if (reachedAt !== undefined && now > reachedAt) for (let i = reachedAt + 1; i <= now; i++) options.onReach?.(steps[i]);
            reachedAt = now;
            // The cart changed: the bar turns to it.
            if (was !== undefined && total !== was) place.show();
            was = total;
        };
        paint(options.total);
        let left = false;
        const drop = () => {
            if (left) return;
            left = true;
            if (goals.get(id) === drop) goals.delete(id);
            place.drop();
        };
        goals.set(id, drop);
        return { element: item, update: paint, remove: drop };
    }

    const bar = el("div", "pg-promo-goal");
    bar.setAttribute("data-pg-promo-goal", options.target ? "inline" : options.place === "bottom" ? "bottom" : "top");
    const text = el("p", "pg-promo-goal-text");
    text.setAttribute("role", "status");
    text.setAttribute("aria-live", "polite");
    const track = el("div", "pg-promo-goal-track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", String(max));
    const fillBar = el("div", "pg-promo-goal-fill");
    track.append(fillBar);
    // Tiers: a mark on the bar for each, its words under it.
    const marks = steps.length > 1 ? steps.map((step) => {
        const mark = el("span", "pg-promo-goal-mark");
        mark.style.setProperty("--pg-promo-goal-at", String(step.at / max));
        const word = el("span", "pg-promo-goal-step", step.label);
        mark.append(word);
        track.append(mark);
        return mark;
    }) : [];
    if (marks.length) bar.setAttribute("data-pg-promo-tiers", "");
    bar.append(text, track);

    let gone = false;
    function remove() {
        if (gone) return;
        gone = true;
        if (goals.get(id) === remove) goals.delete(id);
        bar.setAttribute("data-pg-promo-leaving", "");
        setTimeout(() => bar.remove(), options.target || reduced() ? 0 : 450);
    }
    if (!options.target && options.closable !== false) {
        const close = el("button", "pg-promo-goal-close");
        close.type = "button";
        close.setAttribute("aria-label", L.close);
        close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        close.addEventListener("click", remove);
        bar.append(close);
    }

    let reached: number | undefined;
    function update(total: number) {
        const now = steps.filter((step) => total >= step.at).length - 1;
        const next = steps[now + 1];
        text.replaceChildren(
            next
                ? fill(L.goalLeft, { amount: money(Math.max(0, next.at - total)), goal: next.label })
                : fill(L.goalDone, { goal: steps[steps.length - 1]?.label ?? "" }),
        );
        bar.style.setProperty("--pg-promo-goal-fill", String(Math.min(1, Math.max(0, total / max))));
        track.setAttribute("aria-valuenow", String(Math.max(0, total)));
        track.setAttribute("aria-valuetext", text.textContent ?? "");
        marks.forEach((mark, i) => mark.toggleAttribute("data-pg-promo-reached", i <= now));
        bar.toggleAttribute("data-pg-promo-done", !next);
        // A goal crossed upwards — not on the first paint.
        if (reached !== undefined && now > reached) {
            for (let i = reached + 1; i <= now; i++) options.onReach?.(steps[i]);
            bar.removeAttribute("data-pg-promo-reach");
            void bar.offsetWidth;
            bar.setAttribute("data-pg-promo-reach", "");
        }
        reached = now;
    }
    update(options.total);

    (options.target ?? document.body).append(bar);
    goals.set(id, remove);
    return { element: bar, update, remove };
}

// --- The top bar: a line above the page — free shipping, a code, a few
// messages in turn, a clock. ---

/* An open bar: its remove, and room for a message from outside — the cart
   goal's. */
type BarSlot = {
    remove: () => void;
    add: (item: HTMLElement) => { show: () => void; drop: () => void };
};
const bars = new Map<string, BarSlot>();
const CLOSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ARROW_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

/** Shows a bar at the top of the page; a second with the same id takes the first one's place. */
export function showBar(options: BarOptions): TabHandle {
    const L = { ...LABELS, ...options.labels };
    const id = options.id ?? `bar-${++uid}`;
    bars.get(id)?.remove();

    const bar = el("div", "pg-promo-bar");
    bar.setAttribute("data-pg-promo-bar", options.place ?? "flow");
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", L.announcement);
    const inner = el("div", "pg-promo-bar-inner");
    const track = el("div", "pg-promo-bar-track");
    track.setAttribute("aria-live", "polite");

    const messages = options.messages.map((m) => (typeof m === "string" ? { text: m } : m));
    const items: HTMLElement[] = messages.map((m) => {
        const item = el("p", "pg-promo-bar-message");
        if (m.href) {
            const a = el("a", "pg-promo-bar-link", m.text);
            a.href = m.href;
            item.append(a);
        } else item.append(m.text);
        if (m.code) {
            const value = el("span", "pg-promo-code-value", m.code);
            const code = el("span", "pg-promo-bar-code");
            code.append(value, copyButton(m.code, value, "pg-promo-bar-copy", L));
            item.append(code);
        }
        track.append(item);
        return item;
    });

    let gone = false;
    let at = 0;
    let turning = 0;
    let held = false;
    const many = () => items.length > 1;
    function show(i: number, back = false) {
        if (!items.length) return;
        bar.setAttribute("data-pg-promo-from", back ? "start" : "end");
        at = mod(i, items.length);
        items.forEach((item, k) => {
            // Not the hidden attribute: the others keep their room, so the
            // bar stays as tall as the tallest — and a page's own
            // [hidden] { display: none !important } (Tailwind) cannot fold them.
            item.toggleAttribute("data-pg-promo-current", k === at);
            item.toggleAttribute("inert", k !== at);
            if (k === at) item.removeAttribute("aria-hidden");
            else item.setAttribute("aria-hidden", "true");
        });
        turn();
    }
    // The next one after a while — not while the visitor reads or uses it.
    function turn() {
        clearTimeout(turning);
        if (many() && !held && !gone) turning = window.setTimeout(() => show(at + 1), (options.every ?? 4) * 1000);
    }
    const hold = (on: boolean) => {
        held = on;
        turn();
    };

    // The arrows, once there are a few — a message added later brings them.
    let arrows: HTMLElement[] = [];
    function steppers() {
        if (arrows.length) return;
        const prev = el("button", "pg-promo-bar-step");
        prev.type = "button";
        prev.setAttribute("aria-label", L.previous);
        prev.innerHTML = ARROW_ICON;
        prev.addEventListener("click", () => show(at - 1, true));
        const next = el("button", "pg-promo-bar-step");
        next.type = "button";
        next.setAttribute("aria-label", L.next);
        next.setAttribute("data-pg-promo-next", "");
        next.innerHTML = ARROW_ICON;
        next.addEventListener("click", () => show(at + 1));
        track.before(prev);
        track.after(next);
        arrows = [prev, next];
    }
    inner.append(track);
    if (many()) steppers();
    bar.addEventListener("pointerenter", () => hold(true));
    bar.addEventListener("pointerleave", () => hold(bar.contains(document.activeElement)));
    bar.addEventListener("focusin", () => hold(true));
    bar.addEventListener("focusout", (e) => hold(bar.contains(e.relatedTarget as Node)));

    // The clock: "1 days 02:14:33", or less once under a day.
    let ticking = 0;
    const timer = el("span", "pg-promo-bar-clock");
    const end =
        options.until != null
            ? new Date(options.until).getTime()
            : options.minutes
              ? (clock(id) ?? clock(id, Date.now() + options.minutes * 60_000))!
              : 0;
    function tick() {
        let left = Math.max(0, end - Date.now());
        if (!left || gone) {
            timer.remove();
            return;
        }
        const d = Math.floor(left / 86_400_000);
        left -= d * 86_400_000;
        const hms = [3_600_000, 60_000, 1_000].map((ms) => {
            const n = Math.floor(left / ms);
            left -= n * ms;
            return String(n).padStart(2, "0");
        });
        timer.textContent = (d ? `${d} ${L.days} ` : "") + hms.join(":");
        ticking = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    }
    if (end > Date.now()) {
        timer.setAttribute("role", "timer");
        timer.setAttribute("aria-hidden", "true");
        inner.append(timer);
        tick();
    }
    bar.append(inner);

    function remove() {
        if (gone) return;
        gone = true;
        clearTimeout(turning);
        clearTimeout(ticking);
        if (bars.get(id)?.remove === remove) bars.delete(id);
        bar.setAttribute("data-pg-promo-leaving", "");
        setTimeout(() => bar.remove(), reduced() ? 0 : 350);
    }
    if (options.closable !== false) {
        const close = el("button", "pg-promo-bar-close");
        close.type = "button";
        close.setAttribute("aria-label", L.close);
        close.innerHTML = CLOSE_ICON;
        close.addEventListener("click", () => {
            remove();
            closed(options.id);
        });
        bar.append(close);
    }

    // A message from outside goes first, and shows.
    function add(item: HTMLElement) {
        item.classList.add("pg-promo-bar-message");
        track.prepend(item);
        items.unshift(item);
        if (many()) steppers();
        show(0);
        return {
            show: () => {
                const i = items.indexOf(item);
                if (i >= 0 && i !== at && !gone) show(i);
            },
            drop: () => {
                const i = items.indexOf(item);
                if (i < 0) return;
                items.splice(i, 1);
                item.remove();
                if (!many()) {
                    arrows.forEach((a) => a.remove());
                    arrows = [];
                }
                if (!gone) show(Math.min(at, items.length - 1));
            },
        };
    }

    show(0);
    (options.target ?? document.body).prepend(bar);
    bars.set(id, { remove, add });
    return { element: bar, remove };
}

// --- A QR code, drawn here: byte mode, error correction level M. ---

const QR_ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
const QR_BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

function qrRawModules(v: number) {
    let n = (16 * v + 128) * v + 64;
    if (v >= 2) {
        const align = Math.floor(v / 7) + 2;
        n -= (25 * align - 10) * align - 55;
        if (v >= 7) n -= 36;
    }
    return n;
}

function gfMul(x: number, y: number) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11d);
        z ^= ((y >>> i) & 1) * x;
    }
    return z;
}

function rsRemainder(data: number[], degree: number) {
    const divisor = new Array(degree).fill(0);
    divisor[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
        for (let j = 0; j < degree; j++) {
            divisor[j] = gfMul(divisor[j], root);
            if (j + 1 < degree) divisor[j] ^= divisor[j + 1];
        }
        root = gfMul(root, 2);
    }
    const out = new Array(degree).fill(0);
    for (const b of data) {
        const factor = b ^ out.shift();
        out.push(0);
        divisor.forEach((c, i) => (out[i] ^= gfMul(c, factor)));
    }
    return out;
}

/** The modules of a QR code for the text: true is dark. */
export function qrModules(text: string): boolean[][] {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1;
    const dataCodewords = (ver: number) => Math.floor(qrRawModules(ver) / 8) - QR_ECC[ver] * QR_BLOCKS[ver];
    while (4 + (v <= 9 ? 8 : 16) + bytes.length * 8 > dataCodewords(v) * 8) if (++v > 40) throw new Error("Too long for a QR code");

    // The data: mode, length, bytes, an end and padding.
    const bits: number[] = [];
    const put = (value: number, n: number) => {
        for (let i = n - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    };
    put(4, 4);
    put(bytes.length, v <= 9 ? 8 : 16);
    bytes.forEach((b) => put(b, 8));
    const room = dataCodewords(v) * 8;
    put(0, Math.min(4, room - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xec; bits.length < room; pad ^= 0xec ^ 0x11) put(pad, 8);
    const data: number[] = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));

    // In blocks, each with its error correction, then woven together.
    const blocks = QR_BLOCKS[v];
    const ecc = QR_ECC[v];
    const raw = Math.floor(qrRawModules(v) / 8);
    const short = blocks - (raw % blocks);
    const shortLen = Math.floor(raw / blocks);
    const parts: number[][] = [];
    for (let i = 0, k = 0; i < blocks; i++) {
        const dat = data.slice(k, k + shortLen - ecc + (i < short ? 0 : 1));
        k += dat.length;
        const rem = rsRemainder(dat, ecc);
        if (i < short) dat.push(0);
        parts.push(dat.concat(rem));
    }
    const codewords: number[] = [];
    for (let i = 0; i < parts[0].length; i++)
        parts.forEach((part, j) => {
            if (i !== shortLen - ecc || j >= short) codewords.push(part[i]);
        });

    // The fixed patterns.
    const size = v * 4 + 17;
    const dark = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
    const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
    const set = (x: number, y: number, on: boolean) => {
        dark[y][x] = on;
        fixed[y][x] = true;
    };
    for (let i = 0; i < size; i++) {
        set(6, i, i % 2 === 0);
        set(i, 6, i % 2 === 0);
    }
    for (const [cx, cy] of [
        [3, 3],
        [size - 4, 3],
        [3, size - 4],
    ])
        for (let dy = -4; dy <= 4; dy++)
            for (let dx = -4; dx <= 4; dx++) {
                const x = cx + dx;
                const y = cy + dy;
                const d = Math.max(Math.abs(dx), Math.abs(dy));
                if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
            }
    const align: number[] = [];
    if (v > 1) {
        const n = Math.floor(v / 7) + 2;
        const step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
        align.push(6);
        for (let pos = size - 7; align.length < n; pos -= step) align.splice(1, 0, pos);
    }
    align.forEach((ay, i) =>
        align.forEach((ax, j) => {
            if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) return;
            for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }),
    );
    const format = (mask: number) => {
        const value = (0 << 3) | mask;
        let rem = value;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const f = ((value << 10) | rem) ^ 0x5412;
        const bit = (i: number) => ((f >>> i) & 1) === 1;
        for (let i = 0; i <= 5; i++) set(8, i, bit(i));
        set(8, 7, bit(6));
        set(8, 8, bit(7));
        set(7, 8, bit(8));
        for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
        for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
        for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
        set(8, size - 8, true);
    };
    format(0);
    if (v >= 7) {
        let rem = v;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        const f = (v << 12) | rem;
        for (let i = 0; i < 18; i++) {
            const on = ((f >>> i) & 1) === 1;
            const a = size - 11 + (i % 3);
            const b = Math.floor(i / 3);
            set(a, b, on);
            set(b, a, on);
        }
    }

    // The codewords, in pairs of columns, zigzag from the bottom right.
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++)
            for (let j = 0; j < 2; j++) {
                const x = right - j;
                const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
                if (!fixed[y][x] && i < codewords.length * 8) {
                    dark[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
                    i++;
                }
            }
    }

    // The mask that leaves the fewest look-alikes and runs.
    const masks: ((x: number, y: number) => boolean)[] = [
        (x, y) => (x + y) % 2 === 0,
        (_, y) => y % 2 === 0,
        (x) => x % 3 === 0,
        (x, y) => (x + y) % 3 === 0,
        (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
        (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
        (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
        (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
    ];
    const apply = (m: number) => {
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && masks[m](x, y)) dark[y][x] = !dark[y][x];
    };
    const penalty = () => {
        let score = 0;
        let count = 0;
        const lines: boolean[][] = [];
        for (let a = 0; a < size; a++) {
            lines.push(dark[a]);
            lines.push(dark.map((row) => row[a]));
        }
        for (const line of lines) {
            let run = 1;
            for (let k = 1; k <= size; k++) {
                if (k < size && line[k] === line[k - 1]) run++;
                else {
                    if (run >= 5) score += run - 2;
                    run = 1;
                }
            }
            const s = line.map((d) => (d ? 1 : 0)).join("");
            score += 40 * ((s.match(/(?=10111010000)/g)?.length ?? 0) + (s.match(/(?=00001011101)/g)?.length ?? 0));
        }
        for (let y = 0; y < size; y++)
            for (let x = 0; x < size; x++) {
                if (dark[y][x]) count++;
                if (x < size - 1 && y < size - 1) {
                    const c = dark[y][x];
                    if (dark[y][x + 1] === c && dark[y + 1][x] === c && dark[y + 1][x + 1] === c) score += 3;
                }
            }
        const total = size * size;
        score += 10 * Math.max(0, Math.ceil(Math.abs(count * 20 - total * 10) / total) - 1);
        return score;
    };
    let best = 0;
    let least = Infinity;
    for (let m = 0; m < 8; m++) {
        apply(m);
        format(m);
        const p = penalty();
        if (p < least) {
            least = p;
            best = m;
        }
        apply(m);
    }
    apply(best);
    format(best);
    return dark;
}

// One path, with the four-module quiet zone round it.
function qrSvg(text: string, label: string) {
    const modules = qrModules(text);
    const size = modules.length + 8;
    let d = "";
    modules.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x + 4} ${y + 4}h1v1h-1z`)));
    const svg = svgEl("svg", { viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": label, "shape-rendering": "crispEdges" });
    svg.append(svgEl("rect", { width: size, height: size, class: "pg-promo-qr-ground" }), svgEl("path", { d, class: "pg-promo-qr-dots" }));
    return svg;
}

// --- The app: a code for the first order in the app — a QR on a computer,
// the store's button on a phone. ---

function phone(): "ios" | "android" | null {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
    if (/Android/.test(ua)) return "android";
    return null;
}

/** Opens the app window; a window already open closes first. */
export function openApp(options: AppOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const w = promoWindow("app", options.layout ?? "modal", { id: options.id, title: options.title, text: options.text, onClose: options.onClose }, L, L.continue, L.continue);
    w.panel.append(w.body);
    w.shape();
    if (options.offer) w.body.prepend(el("p", "pg-promo-offer", options.offer));

    const parts: HTMLElement[] = [];
    if (options.code) {
        const ticket = el("div", "pg-promo-code pg-promo-notice-code");
        const value = el("span", "pg-promo-code-value", options.code);
        ticket.append(value, copyButton(options.code, value, "pg-promo-picks-copy", L));
        parts.push(ticket);
    }

    const store = (href: string, name: string) => {
        const a = el("a", "pg-promo-app-store", name);
        a.href = href;
        a.rel = "noopener";
        return a;
    };
    const os = options.device ? (options.device === "computer" ? null : options.device) : phone();
    if (os) {
        w.dialog.setAttribute("data-pg-promo-device", "phone");
        // The store of this phone, as the main button.
        const go = el("a", "pg-promo-button", L.getApp);
        go.href = (os === "ios" ? options.ios : options.android) ?? options.url;
        go.rel = "noopener";
        parts.push(go);
    } else {
        w.dialog.setAttribute("data-pg-promo-device", "computer");
        const scan = el("figure", "pg-promo-app-scan");
        const group = el("div", "pg-imageGroup pg-promo-qr");
        group.append(qrSvg(options.url, L.scan));
        scan.append(group, el("figcaption", "pg-promo-app-caption", L.scan));
        parts.push(scan);
        if (options.ios || options.android) {
            const stores = el("div", "pg-promo-app-stores");
            if (options.ios) stores.append(store(options.ios, "App Store"));
            if (options.android) stores.append(store(options.android, "Google Play"));
            parts.push(stores);
        }
    }
    const stay = el("button", "pg-promo-link", L.continue);
    stay.type = "button";
    stay.addEventListener("click", () => w.dialog.close());
    parts.push(stay);

    const actions = el("div", "pg-promo-notice-actions");
    actions.append(...parts);
    w.form.replaceWith(actions);
    return w.open();
}

// --- The tab's title while the visitor is elsewhere: "Come back — 10% off". ---

let away: (() => void) | null = null;

/** Changes the tab's title while the page is hidden; one at a time. */
export function showAwayTitle(options: AwayOptions): { remove: () => void } {
    away?.();
    const words = ([] as string[]).concat(options.messages);
    // The page's icon — or, with none, one of its own for the while.
    let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    let added = false;
    let out = false;
    let own = "";
    let ownIcon = "";
    let timer = 0;
    let step = 0;

    function swap() {
        // Its words, then the page's own title, in turn.
        const ours = step % 2 === 0;
        document.title = ours ? words[(step / 2) % words.length] : own;
        if (options.icon && link) link.href = ours ? options.icon : ownIcon;
        step++;
        timer = window.setTimeout(swap, (options.every ?? 2) * 1000);
    }
    function back() {
        clearTimeout(timer);
        if (!out) return;
        out = false;
        document.title = own;
        if (added) {
            link?.remove();
            link = null;
            added = false;
        } else if (options.icon && link) link.href = ownIcon;
    }
    function onChange() {
        if (document.hidden) {
            if (out) return;
            out = true;
            own = document.title;
            if (options.icon && !link) {
                link = el("link");
                link.rel = "icon";
                document.head.append(link);
                added = true;
            }
            ownIcon = link?.href ?? "";
            step = 0;
            swap();
        } else back();
    }
    document.addEventListener("visibilitychange", onChange);
    function remove() {
        document.removeEventListener("visibilitychange", onChange);
        back();
        if (away === remove) away = null;
    }
    away = remove;
    return { remove };
}

// --- When: the moments a campaign waits for — leaving, idle, scrolled,
// a while on the page, the back button — and who the visitor is. ---

export type TriggerOptions = {
    /** Fires once, then stops. Default true. */
    once?: boolean;
};

export type ExitOptions = TriggerOptions & {
    /** Seconds on the page before it may fire. Default 3. */
    after?: number;
    /** On a phone: back to the tab after this many seconds away. 0 for never. Default 5. */
    away?: number;
};

// A window open: wait for it to close, so two never stack.
function whenFree(fire: () => void) {
    const open = document.querySelector<HTMLDialogElement>("dialog.pg-promo[open]");
    if (open) open.addEventListener("close", () => setTimeout(() => whenFree(fire), 600), { once: true });
    else fire();
}

// Listens until stopped; each trigger is one of these.
function trigger(cb: () => void, o: TriggerOptions, arm: (fire: () => void) => () => void): () => void {
    let stopped = false;
    let disarm: () => void = () => {};
    const stop = () => {
        stopped = true;
        disarm();
    };
    disarm = arm(() => {
        if (stopped) return;
        if (o.once !== false) stop();
        whenFree(cb);
    });
    return stop;
}

const touch = () => matchMedia("(hover: none)").matches;

/**
 * About to leave: on a computer the pointer heads out of the top of the
 * window; on a phone a quick scroll back up, or a return to the tab after
 * a while away. Returns a function that stops it.
 */
export function whenExitIntent(cb: () => void, options: ExitOptions = {}): () => void {
    const from = Date.now() + (options.after ?? 3) * 1000;
    return trigger(cb, options, (fire) => {
        const ready = () => Date.now() >= from;
        const onOut = (e: MouseEvent) => {
            if (!e.relatedTarget && e.clientY <= 0 && ready()) fire();
        };
        // A fling up after reading down the page.
        let deepest = 0;
        let mark = { y: scrollY, t: performance.now() };
        const onScroll = () => {
            const y = scrollY;
            const t = performance.now();
            deepest = Math.max(deepest, y);
            if (t - mark.t > 300 || y > mark.y) mark = { y, t };
            else if (mark.y - y > 120 && deepest > 400 && ready()) fire();
        };
        let hiddenAt = 0;
        const away = (options.away ?? 5) * 1000;
        const onVisible = () => {
            if (document.hidden) hiddenAt = Date.now();
            else if (hiddenAt && away && Date.now() - hiddenAt >= away && ready()) fire();
        };
        const phone = touch();
        if (phone) {
            addEventListener("scroll", onScroll, { passive: true });
            document.addEventListener("visibilitychange", onVisible);
        } else document.addEventListener("mouseout", onOut);
        return () => {
            document.removeEventListener("mouseout", onOut);
            removeEventListener("scroll", onScroll);
            document.removeEventListener("visibilitychange", onVisible);
        };
    });
}

// A timer that counts only while the page is in view.
function visibleTimer(ms: number, done: () => void) {
    let left = ms;
    let start = 0;
    let timer = 0;
    const run = () => {
        start = Date.now();
        timer = window.setTimeout(done, left);
    };
    const pause = () => {
        clearTimeout(timer);
        left -= Date.now() - start;
    };
    const onVisible = () => (document.hidden ? pause() : run());
    document.addEventListener("visibilitychange", onVisible);
    if (!document.hidden) run();
    return {
        reset() {
            clearTimeout(timer);
            left = ms;
            if (!document.hidden) run();
        },
        stop() {
            clearTimeout(timer);
            document.removeEventListener("visibilitychange", onVisible);
        },
    };
}

/** After `seconds` with no touch, key, pointer or scroll — the page in view. Default 30. */
export function whenIdle(cb: () => void, options: TriggerOptions & { seconds?: number } = {}): () => void {
    return trigger(cb, options, (fire) => {
        const t = visibleTimer((options.seconds ?? 30) * 1000, () => {
            fire();
            if (options.once === false) t.reset();
        });
        const events = ["pointermove", "pointerdown", "keydown", "scroll", "wheel", "touchstart"];
        const busy = () => t.reset();
        events.forEach((e) => addEventListener(e, busy, { passive: true }));
        return () => {
            t.stop();
            events.forEach((e) => removeEventListener(e, busy));
        };
    });
}

/** After `seconds` on the page, counted while it is in view. Default 10. */
export function whenTimeOnPage(cb: () => void, options: { seconds?: number } = {}): () => void {
    return trigger(cb, {}, (fire) => {
        const t = visibleTimer((options.seconds ?? 10) * 1000, fire);
        return () => t.stop();
    });
}

/** Once the visitor has scrolled `percent` of the page. Default 50. */
export function whenScrolled(cb: () => void, options: TriggerOptions & { percent?: number } = {}): () => void {
    return trigger(cb, options, (fire) => {
        let frame = 0;
        let past = false;
        const check = () => {
            frame = 0;
            const room = document.documentElement.scrollHeight - innerHeight;
            const now = room > 0 && (scrollY / room) * 100 >= (options.percent ?? 50);
            // Again only after going back above it.
            if (now && !past) fire();
            past = now;
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(check);
        };
        addEventListener("scroll", onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            removeEventListener("scroll", onScroll);
        };
    });
}

/**
 * The back button: an entry is added to the history after the visitor's
 * first tap or key — browsers skip one added before — and pressing back
 * lands on the page again, calling `cb`. To leave after all, the site
 * calls `history.back()`. Once.
 */
export function whenBackButton(cb: () => void): () => void {
    return trigger(cb, {}, (fire) => {
        let armed = false;
        const arm = () => {
            if (armed) return;
            armed = true;
            removeEventListener("pointerdown", arm);
            removeEventListener("keydown", arm);
            // The router's own state kept with it — Next.js and the like.
            history.pushState({ ...(history.state ?? {}), pgPromo: true }, "");
            addEventListener("popstate", onPop);
        };
        const onPop = () => {
            if (history.state?.pgPromo) return;
            removeEventListener("popstate", onPop);
            fire();
        };
        addEventListener("pointerdown", arm);
        addEventListener("keydown", arm);
        return () => {
            removeEventListener("pointerdown", arm);
            removeEventListener("keydown", arm);
            removeEventListener("popstate", onPop);
        };
    });
}

export type PromoVisitor = {
    /** Visits to the store in this browser, this one too. */
    visits: number;
    /** Pages seen in this visit, this one too. */
    pages: number;
    /** When the first visit was. */
    first: number;
    /** From the first page of this visit: `utm_source`, `utm_medium`, `utm_campaign`. */
    source?: string;
    medium?: string;
    campaign?: string;
    /** The site it came from, when not this one. */
    referrer?: string;
    device: "ios" | "android" | "computer";
};

const VISITOR = "pg-promo-visitor";
let counted = false;

/**
 * Who the visitor is, for the scenarios: a first visit or a return, how
 * many pages so far, where from, which device. The first call on a page
 * counts the page — call it on every page.
 */
export function getPromoVisitor(): PromoVisitor {
    let total = { visits: 0, first: Date.now() };
    let now: { pages: number; source?: string; medium?: string; campaign?: string; referrer?: string } = { pages: 0 };
    try {
        total = { ...total, ...JSON.parse(localStorage.getItem(VISITOR) || "{}") };
        const kept = sessionStorage.getItem(VISITOR);
        if (kept) now = JSON.parse(kept);
        if (!counted) {
            counted = true;
            if (!kept) {
                // The first page of a visit: where it came from.
                total.visits++;
                const q = new URLSearchParams(location.search);
                now.source = q.get("utm_source") ?? undefined;
                now.medium = q.get("utm_medium") ?? undefined;
                now.campaign = q.get("utm_campaign") ?? undefined;
                try {
                    const from = document.referrer && new URL(document.referrer).host;
                    if (from && from !== location.host) now.referrer = from;
                } catch {}
            }
            now.pages++;
            localStorage.setItem(VISITOR, JSON.stringify(total));
            sessionStorage.setItem(VISITOR, JSON.stringify(now));
        }
    } catch {}
    return { ...total, ...now, device: phone() ?? "computer" };
}
