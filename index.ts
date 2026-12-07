/*
 * promo — campaign formats for a store: a wheel, scratch cards, sign-up
 * codes, exit and back-button offers, corner cards and side tabs — and a
 * table of when to show each.
 *
 * The formats come one by one. Ready: the wheel, the sign-up code, the
 * scratch card, the side tab, the corner card and the cart goal bar.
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
 * Prizes and codes are never decided here: `spin` and `submit` ask the
 * site — its server picks the prize, makes the code and keeps one per
 * visitor. A page that made them would hand its codes to anyone who opens
 * the console.
 *
 * One window at a time, a <dialog>: the page under it stays still (Lenis
 * too, with its autoToggle), Escape and the close button shut it. Each
 * window with an `id` remembers its result in this browser (localStorage,
 * `pg-promo`): opened again, it shows the code it gave, not a second try.
 */

export const VERSION = "0.6.0";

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
    /** The wheel's segment to land on; the other formats need none. */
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
};

export type PromoValues = Record<string, string | boolean>;

const LABELS = {
    close: "Close",
    spin: "Spin",
    spinning: "Spinning…",
    claim: "Show my code",
    claiming: "One moment…",
    start: "Get my card",
    starting: "One moment…",
    scratch: "Scratch here",
    revealAll: "Reveal it all",
    goalLeft: "{amount} more for {goal}",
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
    image?: string;
    imageAlt?: string;
    /** A link under the button that closes it: "No thanks, I'll pay full price". */
    decline?: string;
};

export type ScratchOptions = PromoOptions & {
    /** Asks the site what is under the foil — the values of the form in. */
    scratch: (values: PromoValues) => PromoResult | Promise<PromoResult>;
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
    image?: string;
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
    /** Without a target: "top" or "bottom" of the page. Default "top". */
    place?: "top" | "bottom";
    /** An ISO currency for the amounts: "TRY", "EUR". None: plain numbers. */
    currency?: string;
    /** Or your own: (amount) => "₺150". */
    format?: (amount: number) => string;
    /** Without a target, a × to take it away. Default true. */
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
    if (id) return remember(id, null);
    try {
        localStorage.removeItem(KEY);
    } catch {}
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
const narrow = () => matchMedia("(max-width: 40rem)").matches;
const mod = (n: number, m: number) => ((n % m) + m) % m;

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

// --- The window every format shares: the dialog, the form, the result. ---

type Window = {
    dialog: HTMLDialogElement;
    panel: HTMLDivElement;
    body: HTMLDivElement;
    form: HTMLFormElement;
    key: string;
    /** The remembered result, then the new one. */
    result: () => PromoResult | null;
    /** Sets the shape for the screen; again on every resize. */
    shape: (after?: () => void) => void;
    /** Stays above the result once it shows — the scratched card. */
    lead: (node: HTMLElement | null) => void;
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
            const copy = el("button", "pg-promo-button", L.copy);
            copy.type = "button";
            let timer = 0;
            copy.addEventListener("click", () => {
                copyText(r.code!, value).then(() => {
                    copy.textContent = L.copied;
                    copy.setAttribute("data-pg-promo-copied", "");
                    clearTimeout(timer);
                    timer = window.setTimeout(() => {
                        copy.textContent = L.copy;
                        copy.removeAttribute("data-pg-promo-copied");
                    }, 2000);
                });
            });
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
            result = r;
            if (o.id) remember(o.id, r);
            showResult(r);
            o.onResult?.(r);
        });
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
                o.onClose?.(result);
                // Gone once it has faded out.
                setTimeout(() => dialog.remove(), 500);
            },
            { once: true },
        );
        document.body.append(dialog);
        dialog.showModal();
        if (result) showResult(result);
        else (form.querySelector("input") as HTMLElement | null)?.focus();
        return { dialog, close: () => dialog.close() };
    }

    return { dialog, panel, body, form, key, result: () => result, shape, lead: (n) => (above = n), onSubmit, open };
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
        const group = el("div", "pg-imageGroup pg-promo-signup-image");
        const img = el("img");
        img.src = options.image;
        img.alt = options.imageAlt ?? "";
        group.append(img);
        w.panel.append(group);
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

// The foil over a tile: a canvas the pointer wipes away. Once `clear` of it
// is gone, the rest fades.
function foil(tile: HTMLElement, hint: string, clear: number, done: () => void) {
    const canvas = el("canvas", "pg-promo-scratch-foil");
    canvas.setAttribute("aria-hidden", "true");
    tile.append(canvas);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    let w = 0;
    let h = 0;
    let gone = false;

    function paint() {
        const box = tile.getBoundingClientRect();
        const dpr = devicePixelRatio || 1;
        w = box.width;
        h = box.height;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const css = getComputedStyle(tile);
        const prop = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
        const a = prop("--pg-promo-foil", "#b4b4bd");
        const b = prop("--pg-promo-foil-shine", "#ececf1");
        const shine = ctx.createLinearGradient(0, 0, w, h);
        shine.addColorStop(0, a);
        shine.addColorStop(0.5, b);
        shine.addColorStop(1, a);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = shine;
        ctx.fillRect(0, 0, w, h);
        // A little glitter, so it reads as foil.
        ctx.fillStyle = "rgb(255 255 255 / 0.35)";
        for (let i = 0; i < (w * h) / 220; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
        ctx.fillStyle = prop("--pg-promo-foil-ink", "#52525b");
        ctx.font = `700 ${Math.max(11, Math.min(17, w / 11))}px ${css.fontFamily || "sans-serif"}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        // The hint, broken into lines that fit.
        const lines: string[] = [];
        for (const word of hint.split(/\s+/)) {
            const line = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
            if (lines.length && ctx.measureText(line).width <= w - 16) lines[lines.length - 1] = line;
            else lines.push(word);
        }
        const size = parseFloat(ctx.font.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? "14") * 1.25;
        lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size, w - 16));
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

    // How much is gone: every 8th pixel's alpha, read now and then.
    let checking = 0;
    function check() {
        if (gone || checking) return;
        checking = requestAnimationFrame(() => {
            checking = 0;
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            let clearN = 0;
            let all = 0;
            for (let i = 3; i < data.length; i += 32) {
                all++;
                if (data[i] < 64) clearN++;
            }
            if (all && clearN / all >= clear) off();
        });
    }

    let last: { x: number; y: number } | null = null;
    const at = (e: PointerEvent) => {
        const box = canvas.getBoundingClientRect();
        return { x: ((e.clientX - box.left) / box.width) * w, y: ((e.clientY - box.top) / box.height) * h };
    };
    const brush = () => Math.max(12, Math.min(w, h) * 0.16);
    function stroke(from: { x: number; y: number }, to: { x: number; y: number }) {
        ctx.lineWidth = brush() * 2;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x + 0.01, to.y);
        ctx.stroke();
        check();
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

    paint();
    return { off };
}

function scratchCard(reveal: string[], winning: boolean) {
    const card = el("div", "pg-promo-scratch-card");
    card.style.setProperty("--pg-promo-scratch-tiles", String(reveal.length));
    if (reveal.length > 1) card.setAttribute("data-pg-promo-tiles", "");
    if (winning) card.setAttribute("data-pg-promo-match", "");
    const tiles = reveal.map((text) => {
        const tile = el("div", "pg-promo-scratch-tile");
        tile.append(el("span", "pg-promo-scratch-prize", text));
        card.append(tile);
        return tile;
    });
    return { card, tiles };
}

/** Opens a scratch card; a window already open closes first. */
export function openScratch(options: ScratchOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const layout = options.layout ?? "modal";
    const n = Math.max(1, Math.round(options.tiles ?? 1));
    const w = promoWindow("scratch", layout, options, L, L.start, L.starting);

    const under = (r: PromoResult) => {
        const r0 = r.reveal ?? r.title;
        return Array.isArray(r0) ? r0.slice(0, n).concat(Array(Math.max(0, n - r0.length)).fill(r0[0] ?? "")) : Array(n).fill(r0);
    };

    w.panel.append(w.body);
    w.shape();
    w.onSubmit(
        options.scratch,
        (r) =>
            new Promise<void>((done) => {
                const { card, tiles } = scratchCard(under(r), !!r.code);
                const all = el("button", "pg-promo-link", L.revealAll);
                all.type = "button";
                const stage = el("div", "pg-promo-scratch-stage");
                stage.append(card, all);
                w.form.replaceWith(stage);
                w.dialog.setAttribute("data-pg-promo-state", "scratching");
                // Under the foil, nothing to read out until it is off.
                card.setAttribute("aria-hidden", "true");
                let left = tiles.length;
                const foils = tiles.map((tile) =>
                    foil(tile, L.scratch, options.clear ?? 0.5, () => {
                        if (--left) return;
                        card.removeAttribute("aria-hidden");
                        w.lead(card);
                        // A moment to see it, then the code.
                        setTimeout(done, reduced() ? 150 : 700);
                    }),
                );
                all.addEventListener("click", () => foils.forEach((f) => f.off()));
            }),
    );

    // Scratched before: the card as it was left, and the code.
    const before = w.result();
    if (before) w.lead(scratchCard(under(before), !!before.code).card);
    return w.open();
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
        const group = el("div", "pg-imageGroup pg-promo-corner-image");
        const img = el("img");
        img.src = options.image;
        img.alt = options.imageAlt ?? "";
        group.append(img);
        card.append(group);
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
        const copy = el("button", "pg-promo-corner-copy", L.copy);
        copy.type = "button";
        let timer = 0;
        copy.addEventListener("click", () => {
            copyText(options.code!, value).then(() => {
                copy.textContent = L.copied;
                copy.setAttribute("data-pg-promo-copied", "");
                clearTimeout(timer);
                timer = window.setTimeout(() => {
                    copy.textContent = L.copy;
                    copy.removeAttribute("data-pg-promo-copied");
                }, 2000);
            });
        });
        row.append(value, copy);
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

    const bar = el("div", "pg-promo-goal");
    bar.setAttribute("data-pg-promo-goal", options.target ? "inline" : options.place ?? "top");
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
