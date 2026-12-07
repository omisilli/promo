export declare const VERSION = "0.6.0";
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
declare const LABELS: {
    close: string;
    spin: string;
    spinning: string;
    claim: string;
    claiming: string;
    start: string;
    starting: string;
    scratch: string;
    revealAll: string;
    goalLeft: string;
    goalDone: string;
    email: string;
    copy: string;
    copied: string;
    continue: string;
    error: string;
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
    action?: {
        label: string;
        href?: string;
        onClick?: () => void;
    };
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
/** The result this browser was given for a window — null if none. */
export declare function getPromoResult(id: string): PromoResult | null;
/** Forgets one window's result, or — with no id — every one. */
export declare function forgetPromo(id?: string): void;
/** Opens a wheel; a window already open closes first. */
export declare function openWheel(options: WheelOptions): PromoHandle;
/** Opens a sign-up form that gives a code; a window already open closes first. */
export declare function openSignup(options: SignupOptions): PromoHandle;
/** Opens a scratch card; a window already open closes first. */
export declare function openScratch(options: ScratchOptions): PromoHandle;
/** A tab on the edge of the screen that opens something — a window, mostly. */
export declare function showTab(options: TabOptions): TabHandle;
/**
 * A small card in a corner of the page — an offer, a product, a word of
 * trust. Not a window: the page stays free under it.
 */
export declare function showCorner(options: CornerOptions): TabHandle;
/**
 * A bar that fills as the cart grows: what is left to free shipping or the
 * next discount, and the goals on the way. Call update(total) whenever the
 * cart changes.
 */
export declare function showCartGoal(options: GoalOptions): GoalHandle;
export {};
