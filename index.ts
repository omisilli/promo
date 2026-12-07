/*
 * promo — campaign formats for a store: a wheel, scratch cards, sign-up
 * codes, exit and back-button offers, corner cards and side tabs — and a
 * table of when to show each.
 *
 * The formats come one by one. The first: the wheel.
 *
 *   openWheel({
 *       segments: [{ id: "p4", label: "%4" }, { id: "tl350", label: "350 TL" }, …],
 *       fields: [{ name: "phone", label: "Phone", type: "tel" }],
 *       consents: [{ name: "kvkk", html: "I have read the <a href=…>notice</a>.", required: true }],
 *       spin: (values) => fetch("/api/wheel", …).then((r) => r.json()),
 *   });
 *
 * Where the wheel stops is never decided here: `spin` asks the site — its
 * server picks the prize and the code, and answers with the segment to land
 * on. A wheel that picked in the browser would hand its codes to anyone who
 * opens the console.
 *
 * One window at a time, a <dialog>: the page under it stays still (Lenis
 * too, with its autoToggle), Escape and the close button shut it. Each
 * wheel with an `id` remembers its result in this browser (localStorage,
 * `pg-promo`): opened again, it shows the code it gave, not a second spin.
 */

export const VERSION = "0.2.0";

export type PromoField = {
    /** The key in the values `spin` receives. */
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
    /** The segment the wheel lands on. */
    segment: string;
    title: string;
    text?: string;
    /** The code to copy. None: a result without one — "next time". */
    code?: string;
};

export type PromoValues = Record<string, string | boolean>;

const LABELS = {
    close: "Close",
    spin: "Spin",
    spinning: "Spinning…",
    copy: "Copy",
    copied: "Copied",
    continue: "Continue shopping",
    error: "Something went wrong. Please try again.",
};

export type WheelOptions = {
    segments: WheelSegment[];
    /** Asks the site where the wheel stops — the values of the form in. */
    spin: (values: PromoValues) => PromoResult | Promise<PromoResult>;
    /** Remembers the result in this browser under this name. */
    id?: string;
    /**
     * "side": a panel from the left, half the wheel showing at its edge ·
     * "modal": in the middle, the wheel beside the form · "sheet": from the
     * bottom, the wheel above. On a narrow screen every one is a sheet.
     */
    layout?: "side" | "modal" | "sheet";
    title?: string;
    text?: string;
    fields?: PromoField[];
    consents?: PromoConsent[];
    /** The button's word; labels.spin by default. */
    button?: string;
    /** An image in the middle of the wheel — the store's logo. */
    logo?: string;
    /** How long the wheel turns, in ms. Default 5000; 600 for reduced motion. */
    duration?: number;
    labels?: Partial<typeof LABELS>;
    onResult?: (result: PromoResult) => void;
    onClose?: (result: PromoResult | null) => void;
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

/** The result this browser was given for a wheel — null if none. */
export function getPromoResult(id: string): PromoResult | null {
    return results()[id] ?? null;
}

/** Forgets one wheel's result, or — with no id — every one. */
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

// The wheel, drawn once: slice 0 centred on 0° (three o'clock), the rest
// clockwise. It turns as a whole; the pointer and the hub stay still.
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
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    // Without the clipboard API (an http page, an old browser): select and copy.
    const range = document.createRange();
    range.selectNodeContents(from);
    const selection = getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    document.execCommand("copy");
    return Promise.resolve();
}

// --- The wheel. ---

/** Opens a wheel; a window already open closes first. */
export function openWheel(options: WheelOptions): PromoHandle {
    const L = { ...LABELS, ...options.labels };
    const segments = options.segments;
    const layout = options.layout ?? "side";
    const n = segments.length;
    const step = 360 / n;
    const key = `pg-promo-${++uid}`;

    document.querySelectorAll<HTMLDialogElement>("dialog.pg-promo[open]").forEach((d) => d.close());

    const dialog = el("dialog", "pg-promo pg-promo-wheel");
    dialog.setAttribute("data-pg-promo-layout", layout);
    dialog.setAttribute("aria-labelledby", `${key}-title`);
    // Lenis leaves the wheel's own scrolling alone.
    dialog.setAttribute("data-lenis-prevent", "");

    const panel = el("div", "pg-promo-panel");
    const close = el("button", "pg-promo-close");
    close.type = "button";
    close.setAttribute("aria-label", L.close);
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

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

    const body = el("div", "pg-promo-body");
    const title = el("h2", "pg-promo-title", options.title ?? "");
    title.id = `${key}-title`;
    const text = el("p", "pg-promo-text", options.text ?? "");
    if (!options.text) text.hidden = true;

    const form = el("form", "pg-promo-form");
    (options.fields ?? []).forEach((f, i) => form.append(field(f, `${key}-f${i}`)));
    (options.consents ?? []).forEach((c) => form.append(consent(c)));
    const error = el("p", "pg-promo-error", L.error);
    error.setAttribute("role", "alert");
    error.hidden = true;
    const button = el("button", "pg-promo-button", options.button ?? L.spin);
    button.type = "submit";
    form.append(error, button);

    body.append(title, text, form);
    panel.append(close, stage, body);
    dialog.append(panel);
    document.body.append(dialog);

    // --- Turning. ---
    let rotation = 0;
    let won = -1;
    let result: PromoResult | null = options.id ? getPromoResult(options.id) : null;
    let busy = false;

    // Where the pointer is, in degrees — 0 three o'clock, -90 the top — as
    // the stylesheet says for the shape on screen.
    const pointerAngle = () => parseFloat(getComputedStyle(dialog).getPropertyValue("--pg-promo-wheel-pointer")) || 0;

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

    // The shape follows the screen: on a narrow one, every layout a sheet.
    const shape = () => {
        dialog.setAttribute("data-pg-promo-shape", narrow() ? "sheet" : layout);
        if (won >= 0 && !busy) turn(landing(won, 0, 0, 0), 0);
    };
    shape();
    addEventListener("resize", shape);

    // --- The result. ---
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
        body.replaceChildren(box);
        (first ?? go).focus();
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (busy) return;
        const values: PromoValues = {};
        for (const input of form.querySelectorAll("input")) values[input.name] = input.type === "checkbox" ? input.checked : input.value.trim();
        busy = true;
        error.hidden = true;
        button.disabled = true;
        button.textContent = L.spinning;
        dialog.setAttribute("data-pg-promo-state", "spinning");
        let r: PromoResult;
        try {
            r = await options.spin(values);
        } catch (err) {
            console.error(err);
            busy = false;
            button.disabled = false;
            button.textContent = options.button ?? L.spin;
            dialog.removeAttribute("data-pg-promo-state");
            error.hidden = false;
            return;
        }
        const i = Math.max(0, segments.findIndex((s) => s.id === r.segment));
        const fast = reduced();
        const ms = fast ? 600 : options.duration ?? 5000;
        await turn(landing(i, rotation, fast ? 1 : 6, (Math.random() - 0.5) * step * 0.6), ms);
        busy = false;
        mark(i);
        result = r;
        if (options.id) remember(options.id, r);
        showResult(r);
        options.onResult?.(r);
    });

    // Opened before: the wheel where it stopped, and the code it gave.
    if (result) {
        const i = segments.findIndex((s) => s.id === result!.segment);
        if (i >= 0) {
            mark(i);
            turn(landing(i, 0, 0, 0), 0);
        }
    }

    // --- Open and close. ---
    close.addEventListener("click", () => dialog.close());
    // A click on the backdrop lands on the dialog itself.
    dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener(
        "close",
        () => {
            removeEventListener("resize", shape);
            options.onClose?.(result);
            // Gone once it has faded out.
            setTimeout(() => dialog.remove(), 500);
        },
        { once: true },
    );

    dialog.showModal();
    if (result) showResult(result);
    else (form.querySelector("input") as HTMLElement | null)?.focus();

    return { dialog, close: () => dialog.close() };
}
