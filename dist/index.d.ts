export declare const VERSION = "0.10.0";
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
declare const LABELS: {
    close: string;
    spin: string;
    spinning: string;
    claim: string;
    claiming: string;
    retry: string;
    pick: string;
    pairs: string;
    card: string;
    scratch: string;
    revealAll: string;
    add: string;
    added: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    announcement: string;
    previous: string;
    next: string;
    scan: string;
    getApp: string;
    goalLeft: string;
    goalStart: string;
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
    action?: {
        label: string;
        href?: string;
        onClick?: () => void;
    };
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
export type PromoImage = string | {
    src: string;
    srcset?: string;
    sizes?: string;
    /** Other formats or crops, the first that fits: `<source>`s of a `<picture>`. */
    sources?: {
        srcset: string;
        type?: string;
        sizes?: string;
        media?: string;
    }[];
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
    coupon?: {
        code: string;
        text?: string;
    };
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
    leave?: {
        label: string;
        onClick: () => void;
    };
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
    action?: {
        label: string;
        href?: string;
        onClick?: () => void;
    };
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
/** The result this browser was given for a window — null if none. */
export declare function getPromoResult(id: string): PromoResult | null;
/** Forgets one window's result, or — with no id — every one. */
export declare function forgetPromo(id?: string): void;
/**
 * Whether the thing kept under `id` may show now, by the rules. A window
 * counts its showings and its closes by itself; the bar, the tab, the
 * corner card and the countdown count their closes.
 */
export declare function shouldShowPromo(id: string, rules?: LimitRules): boolean;
/** What is kept for `id`: its showings in this visit, when it was last closed, when the visitor ordered. */
export declare function getPromoSeen(id: string): {
    shown: number;
    closed?: number;
    ordered?: number;
};
/** Tells the package the visitor ordered — on the thank-you page. */
export declare function promoOrdered(): void;
/** Opens a wheel; a window already open closes first. */
export declare function openWheel(options: WheelOptions): PromoHandle;
/** Opens a sign-up form that gives a code; a window already open closes first. */
export declare function openSignup(options: SignupOptions): PromoHandle;
/**
 * Opens a scratch card; a window already open closes first. The card comes
 * first: scratched, a win asks for the form's details, then gives the code.
 */
export declare function openScratch(options: ScratchOptions): PromoHandle;
/**
 * Opens gift boxes; a window already open closes first. A box picked opens
 * on its prize; a win asks for the form's details, then gives the code.
 */
export declare function openGifts(options: GiftOptions): PromoHandle;
/**
 * Opens memory cards; a window already open closes first. Turned two at a
 * time, a pair wins; a win asks for the form's details, then gives the code.
 */
export declare function openMemory(options: MemoryOptions): PromoHandle;
/** Opens an announcement; a window already open closes first. */
export declare function openNotice(options: NoticeOptions): PromoHandle;
/** Opens a coupon with products; a window already open closes first. */
export declare function openPicks(options: PicksOptions): PromoHandle;
/** Shows a countdown; a second with the same id takes the first one's place. */
export declare function showCountdown(options: CountdownOptions): TabHandle;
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
/** Shows a bar at the top of the page; a second with the same id takes the first one's place. */
export declare function showBar(options: BarOptions): TabHandle;
/** The modules of a QR code for the text: true is dark. */
export declare function qrModules(text: string): boolean[][];
/** Opens the app window; a window already open closes first. */
export declare function openApp(options: AppOptions): PromoHandle;
/** Changes the tab's title while the page is hidden; one at a time. */
export declare function showAwayTitle(options: AwayOptions): {
    remove: () => void;
};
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
/**
 * About to leave: on a computer the pointer heads out of the top of the
 * window; on a phone a quick scroll back up, or a return to the tab after
 * a while away. Returns a function that stops it.
 */
export declare function whenExitIntent(cb: () => void, options?: ExitOptions): () => void;
/** After `seconds` with no touch, key, pointer or scroll — the page in view. Default 30. */
export declare function whenIdle(cb: () => void, options?: TriggerOptions & {
    seconds?: number;
}): () => void;
/** After `seconds` on the page, counted while it is in view. Default 10. */
export declare function whenTimeOnPage(cb: () => void, options?: {
    seconds?: number;
}): () => void;
/** Once the visitor has scrolled `percent` of the page. Default 50. */
export declare function whenScrolled(cb: () => void, options?: TriggerOptions & {
    percent?: number;
}): () => void;
/**
 * The back button: an entry is added to the history after the visitor's
 * first tap or key — browsers skip one added before — and pressing back
 * lands on the page again, calling `cb`. To leave after all, the site
 * calls `history.back()`. Once.
 */
export declare function whenBackButton(cb: () => void): () => void;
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
/**
 * Who the visitor is, for the scenarios: a first visit or a return, how
 * many pages so far, where from, which device. The first call on a page
 * counts the page — call it on every page.
 */
export declare function getPromoVisitor(): PromoVisitor;
export {};
