export declare const VERSION = "0.3.0";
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
};
export type PromoValues = Record<string, string | boolean>;
declare const LABELS: {
    close: string;
    spin: string;
    spinning: string;
    claim: string;
    claiming: string;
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
export {};
