"use client";

import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type ReactNode,
} from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { initImage } from "@plusguard/image";
import { initLoadingProgress, startLoading } from "@plusguard/loading-progress";
import {
    forgetPromo,
    getPromoSeen,
    getPromoVisitor,
    openApp,
    openGifts,
    openMemory,
    openNotice,
    openPicks,
    openScratch,
    openSignup,
    openWheel,
    promoOrdered,
    shouldShowPromo,
    showAwayTitle,
    showBar,
    showCartGoal,
    showCorner,
    showCountdown,
    showTab,
    whenBackButton,
    whenExitIntent,
    whenIdle,
    whenScrolled,
    whenTimeOnPage,
    type GoalHandle,
    type PromoHandle,
    type PromoResult,
    type TabHandle,
} from "@plusguard/promo";
import { initScrollbar } from "@plusguard/scrollbar";
import "lenis/dist/lenis.css";
import "@plusguard/promo/index.css";
import "@plusguard/image/index.css";
import "@plusguard/skeleton/index.css";
import "@plusguard/loading-progress/index.css";
import "@plusguard/scrollbar/index.css";
import "../example.css";
import { DATA } from "./data";
// Demo only: the box at the top left. On a site, leave both out.
import { DemoWait, readWait } from "./DemoWait";
import "../demo.css";

/*
 * promo, in practice: the same page as examples/static, the way we would build it
 * on a site — with our other packages doing their part.
 *
 *   skeleton           grey before the data: the shop's products and the cart, the
 *                      countdown, the scenarios — each the size of the real one —
 *                      and the products in the coupon's window
 *   loading-progress   the line along the top until all of it is there, and again
 *                      for each prize, code and picture asked for — above the open
 *                      window too
 *   image              the windows' pictures: grey until each is loaded
 *   scrollbar, Lenis   Plus Scroll: the page's scroll and its bar — what we
 *                      recommend; the page works the same without them
 *
 * Every window opens at once; what the server sends comes into it. A window builds
 * its own <dialog> on <body> — nothing to render. Keep the handle to close it when
 * the component goes (a route change).
 *
 * On the skeleton every site of ours has: .pg-body > .pg-bodyUp +
 * .pg-bodyDown.
 *
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <LoadingLine />
 *       <PlusGuard />
 *       <SmoothScroll />
 *       <Bar />
 *       <div className="pg-body">…</div>
 *   </body>
 *
 * On Next, loading-progress wants to hear of a route change as well:
 * doneLoading(), in its README.
 */
export function PlusGuard() {
    // A layout effect: it runs before the page is drawn, so nothing comes in
    // before the packages are there to see it.
    useLayoutEffect(() => {
        const stops = [initLoadingProgress(), initImage(), initScrollbar()];
        return () => stops.reverse().forEach((stop) => stop());
    }, []);
    return null;
}

/* Written "loading": it runs from the first paint, and fills once the page has
   loaded and nothing on it is aria-busy any more. A popover: see ask. */
export function LoadingLine() {
    return <div className="line" popover="manual" data-pg-loading-progress="" data-pg-loading-progress-state="loading" suppressHydrationWarning />;
}

/* Plus Scroll, recommended: Lenis and our own bar. Either works without the
   other, and there is nothing to hand over: the bar reads the real scroll, which
   Lenis moves. autoToggle stops Lenis while an open window locks the page. */
export function SmoothScroll() {
    return (
        <ReactLenis root options={{ autoRaf: true, autoToggle: true }}>
            <LenisHands />
        </ReactLenis>
    );
}

/* Our own bar taken hold of, a glide still running stops there. */
function LenisHands() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        const onPress = (e: PointerEvent) => {
            if ((e.target as Element).closest('[data-pg-scrollbar=""]')) lenis.scrollTo(lenis.scroll, { immediate: true });
        };
        addEventListener("pointerdown", onPress, true);
        return () => removeEventListener("pointerdown", onPress, true);
    }, [lenis]);
    return null;
}

/* The page's bar: the strip along the edge, the grip you hold, the thumb you
   see. Left out, the browser's own shows. */
export function Bar() {
    return (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip="">
                <div data-pg-scrollbar-thumb="" />
            </div>
        </div>
    );
}

/* The server, played by a timer: on a site, a fetch — or the server's own HTML,
   with no wait at all. It takes as long as the box at the top left says. The line
   at the top runs meanwhile. */
function useServer<T>(answer: T): T | null {
    const [here, setHere] = useState<T | null>(null);
    useEffect(() => {
        const done = startLoading();
        const timer = setTimeout(() => {
            setHere(answer);
            done();
        }, readWait());
        return () => {
            clearTimeout(timer);
            done();
        };
    }, [answer]);
    return here;
}

/* Asked for later — a prize, a code, a window's picture: the line runs again. On
   the top layer, after the window that asks: seen above it. */
function ask(): Promise<void>;
function ask<T>(answer: T): Promise<T>;
function ask(answer?: unknown) {
    const done = startLoading();
    queueMicrotask(() => {
        const line = document.querySelector<HTMLElement>("[data-pg-loading-progress]");
        line?.hidePopover();
        line?.showPopover();
    });
    return new Promise((here) => setTimeout(here, readWait(), answer)).finally(done);
}

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/* ---------------------------------------------------------------------
 * The campaigns.
 * ------------------------------------------------------------------- */

/* What the server sends: the shop's products — a name, a price — and each scenario
   with its campaign's words. */
export type CampaignData = {
    products: [string, number][];
    scenarios: Scenario[];
};

type Lang = "tr" | "en";
type Settings = {
    lang: Lang;
    layout: "side" | "modal" | "sheet";
    asks: "phone" | "email";
    logo: "logo" | "none";
    sLayout: "modal" | "sheet";
    sAsks: "email" | "both";
    sImage: "image" | "none";
    xLayout: "modal" | "sheet";
    xTiles: "one" | "three";
    xAsks: "email" | "none";
    tSide: "right" | "left";
    tOpens: "signup" | "wheel" | "scratch";
    tAfter: "tab" | "none";
    cCorner: "bottom-left" | "bottom-right";
    cKind: "returning" | "product" | "checkout";
    cAfter: "tab" | "none";
    gPlace: "cart" | "top" | "bottom" | "bar";
    gSteps: "one" | "tiers";
    pLayout: "modal" | "sheet" | "page";
    pKind: "back" | "cart" | "added";
    pAdd: "add" | "none";
    dPlace: "inline" | "top" | "bottom";
    dEnds: "date" | "minutes";
    dWith: "code" | "action" | "none";
    bLayout: "modal" | "sheet";
    bBoxes: "3" | "4";
    bAsks: "email" | "none";
    mLayout: "modal" | "sheet";
    mPairs: "3" | "4";
    mAsks: "email" | "none";
    nLayout: "modal" | "sheet";
    nPicture: "drawing" | "photo" | "none";
    nRatio: "band" | "own";
    nFog: "clear" | "fog";
    nWith: "code" | "action";
    rPlace: "flow" | "sticky" | "fixed";
    rMessages: "one" | "three" | "goal";
    rClock: "tonight" | "none";
    aLayout: "modal" | "sheet";
    aDevice: "auto" | "computer" | "ios";
    wWords: "one" | "two";
    wIcon: "own" | "gift";
    fVisit: "1" | "2" | "0";
    fClose: "1" | "7" | "0";
    fOrder: "never" | "still";
    eWhen: "exit" | "idle" | "scroll" | "time" | "back";
};

// --- What the windows say, in both languages. ---
const FORMATS: Record<string, { tr: string; en: string; ready?: boolean }> = {
    wheel: { tr: "Çark", en: "Wheel", ready: true },
    scratch: { tr: "Kazı kartı", en: "Scratch cards", ready: true },
    gift: { tr: "Hediye kutusu", en: "Gift boxes", ready: true },
    memory: { tr: "Hafıza kartları", en: "Memory cards", ready: true },
    signup: { tr: "Form karşılığı kod", en: "Sign-up code", ready: true },
    products: { tr: "Kupon + ürünler", en: "Coupon + products", ready: true },
    corner: { tr: "Köşe kartı", en: "Corner card", ready: true },
    tab: { tr: "Kenar sekmesi", en: "Side tab", ready: true },
    countdown: { tr: "Geri sayım", en: "Countdown", ready: true },
    bar: { tr: "Üst şerit", en: "Top bar", ready: true },
    shipping: { tr: "Kargo çubuğu", en: "Cart goal bar", ready: true },
    notice: { tr: "Duyuru", en: "Announcement", ready: true },
    app: { tr: "Uygulama + QR", en: "App + QR", ready: true },
};

export type Scenario = {
    id: string;
    tr: [string, string];
    en: [string, string];
    formats: string[];
    wheel?: [string, string];
    /** The sign-up code's offer, title and text: Turkish, English. */
    signup?: [[string, string, string], [string, string, string]];
    /** The scratch card's title and text: Turkish, English. */
    scratch?: [[string, string], [string, string]];
    tiles?: number;
    /** The gift boxes' title and text: Turkish, English. */
    gift?: [[string, string], [string, string]];
    /** The memory cards' title and text: Turkish, English. */
    memory?: [[string, string], [string, string]];
    /** Which announcement. */
    notice?: Notice;
    /** false: the scratch card asks for nothing — the store knows them. */
    scratchAsks?: boolean;
    /** The corner card: badge, title, text — Turkish, English; what it shows. */
    corner?: [[string, string, string], [string, string, string]];
    cornerKind?: "code" | "dress" | "belt" | "trust";
    cornerCode?: string;
    /** The cart goal bar with its tiers. */
    goalTiers?: boolean;
    layout?: Settings["layout"];
};

// The prizes: the label on the wheel, what the result says, how often it
// comes up. A real store decides this on its server.
type Prize = { id: string; weight: number; tr: [string, string, string]; en: [string, string, string]; lose?: boolean };
const PRIZES: Prize[] = [
    { id: "p4", weight: 30, tr: ["%4", "Tebrikler! %4 indirim kazandınız", "800 TL ve üzeri alışverişlerde geçerli."], en: ["4%", "You won 4% off!", "On orders of ₺800 and more."] },
    { id: "tl350", weight: 3, tr: ["350 TL", "Tebrikler! 350 TL indirim kazandınız", "3.000 TL ve üzeri alışverişlerde geçerli."], en: ["₺350", "You won ₺350 off!", "On orders of ₺3,000 and more."] },
    { id: "p8", weight: 20, tr: ["%8", "Tebrikler! %8 indirim kazandınız", "1.000 TL ve üzeri alışverişlerde geçerli."], en: ["8%", "You won 8% off!", "On orders of ₺1,000 and more."] },
    { id: "ship", weight: 15, tr: ["Kargo\nbedava", "Tebrikler! Kargo bizden", "Bir sonraki siparişinde kargo ücretsiz."], en: ["Free\nshipping", "Free shipping is yours!", "On your next order."] },
    { id: "p20", weight: 2, tr: ["%20", "Tebrikler! %20 indirim kazandınız", "2.000 TL ve üzeri alışverişlerde geçerli."], en: ["20%", "You won 20% off!", "On orders of ₺2,000 and more."] },
    { id: "tl150", weight: 8, tr: ["150 TL", "Tebrikler! 150 TL indirim kazandınız", "1.500 TL ve üzeri alışverişlerde geçerli."], en: ["₺150", "You won ₺150 off!", "On orders of ₺1,500 and more."] },
    { id: "p10", weight: 12, tr: ["%10", "Tebrikler! %10 indirim kazandınız", "1.200 TL ve üzeri alışverişlerde geçerli."], en: ["10%", "You won 10% off!", "On orders of ₺1,200 and more."] },
    { id: "none", weight: 10, tr: ["Bir dahaki\nsefere", "Bu sefer olmadı", "Bir sonraki kampanyada tekrar dene."], en: ["Next\ntime", "Not this time", "Try again in our next campaign."], lose: true },
];

const TEXT = {
    tr: {
        text: "Bugün şanslı gününde olabilirsin.",
        button: "Çevir Kazan",
        name: "Ad Soyad",
        phone: "Cep telefonu",
        phoneHint: "5xx xxx xx xx",
        phoneOptional: "Cep telefonu (isteğe bağlı)",
        email: "E-posta",
        kvkk: 'Paylaştığım bilgilerin KVKK kapsamında işlenmesine ilişkin <a href="#">Aydınlatma Metni</a>\'ni okudum.',
        etk: "Kampanya ve indirimlerden e-posta, SMS ve WhatsApp ile haberdar olmak istiyorum.",
        decline: "Hayır, indirim istemiyorum",
        cornerAction: ["Sepete ekle", "Ürüne git"],
        goals: ["Ücretsiz kargo", "%5 indirim", "%10 indirim"],
        money: (n: number) => `${n.toLocaleString("tr-TR")} TL`,
        ready: ["Kodun hazır!", "500 TL ve üzeri alışverişlerde geçerli."],
        claimText: "Kodunu almak için e-postanı bırak.",
        labels: { close: "Kapat", spin: "Çevir", spinning: "Çark dönüyor…", claim: "Kodumu göster", claiming: "Bir saniye…", retry: "Tekrar dene", pick: "Bir kutu seç", pairs: "İki kart çevir, eşini bul", card: "Kart {n}", scratch: "Kazımak için sürükle", revealAll: "Hepsini aç", add: "Sepete ekle", added: "Eklendi", days: "gün", hours: "saat", minutes: "dk", seconds: "sn", announcement: "Duyuru", previous: "Önceki", next: "Sonraki", scan: "Telefonunun kamerasıyla okut", getApp: "Uygulamayı indir", goalLeft: "{goal} için {amount} daha", goalDone: "{goal} senin!", goalStart: "{goal}: {amount} ve üzeri", email: "E-posta", copy: "Kopyala", copied: "Kopyalandı", continue: "Alışverişe devam et", error: "Bir sorun oldu, tekrar dener misin?" },
    },
    en: {
        text: "Today might be your lucky day.",
        button: "Spin to win",
        name: "Full name",
        phone: "Phone",
        phoneHint: "5xx xxx xx xx",
        phoneOptional: "Phone (optional)",
        email: "E-mail",
        kvkk: 'I have read the <a href="#">privacy notice</a> on how my details are used.',
        etk: "Send me campaigns and discounts by e-mail, SMS and WhatsApp.",
        decline: "No thanks, I don't want a discount",
        cornerAction: ["Add to cart", "See the dress"],
        goals: ["free shipping", "5% off", "10% off"],
        money: (n: number) => `₺${n.toLocaleString("en")}`,
        ready: ["Your code is ready!", "On orders of ₺500 and more."],
        claimText: "Leave your e-mail to get your code.",
        labels: {},
    },
};

// A small logo for the middle, drawn here.
const LOGO =
    "data:image/svg+xml," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#f39c1f"/><text x="32" y="41" font-family="system-ui,sans-serif" font-size="26" font-weight="800" text-anchor="middle" fill="#fff">CS</text></svg>',
    );

// A picture beside the sign-up form, drawn here: a gift.
const GIFT =
    "data:image/svg+xml," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd8a8"/><stop offset="1" stop-color="#f76707"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><circle cx="330" cy="80" r="80" fill="#fff" opacity=".18"/><circle cx="50" cy="440" r="120" fill="#fff" opacity=".12"/><g transform="translate(110 170)"><rect x="0" y="70" width="180" height="140" rx="12" fill="#fff"/><rect x="-12" y="34" width="204" height="48" rx="12" fill="#fff4e6"/><rect x="80" y="34" width="20" height="176" fill="#e8590c"/><path d="M90 34C70-10 22-4 38 22C52 42 80 36 90 34C100 36 128 42 142 22C158-4 110-10 90 34Z" fill="#e8590c"/></g></svg>',
    );

// Pictures for the products, drawn here.
const PICTURES = {
    dress: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#efe9e1"/><path d="M48 22h24l4 14-6 6 14 56H36l14-56-6-6z" fill="#7a7a72"/></svg>',
    belt: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#efe9e1"/><rect x="14" y="52" width="92" height="16" rx="3" fill="#6b5a4a"/><rect x="30" y="47" width="22" height="26" rx="3" fill="none" stroke="#c9a86a" stroke-width="5"/></svg>',
    bag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#efe9e1"/><path d="M45 52c0-16 30-16 30 0" fill="none" stroke="#a8814f" stroke-width="5"/><path d="M32 52h56l-6 38H38z" fill="#d9b77a"/></svg>',
    scarf: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#efe9e1"/><path d="M30 34h60l-8 14H38z" fill="#b5485d"/><path d="M50 48h13l-4 46H46z" fill="#c9617a"/><path d="M62 48h12l7 40-12 4z" fill="#b5485d"/></svg>',
};

// The coupon with products: the best sellers, what is in the cart, what
// goes with it — each with its own code.
type Good = "dress" | "bag" | "scarf" | "belt";
const GOODS: Record<Good, { price: number; was?: number; tr: string[]; en: string[] }> = {
    dress: { price: 1250, was: 1560, tr: ["Keten Gömlek Elbise", "-%20"], en: ["Linen shirt dress", "-20%"] },
    bag: { price: 690, tr: ["Hasır Çanta", "Çok satan"], en: ["Straw bag", "Best seller"] },
    scarf: { price: 520, was: 650, tr: ["İpek Eşarp"], en: ["Silk scarf"] },
    belt: { price: 450, tr: ["Deri Kemer"], en: ["Leather belt"] },
};
const PICKS: Record<Settings["pKind"], { code: string; goods: Good[]; tr: string[]; en: string[] }> = {
    back: {
        code: "KAL10",
        goods: ["dress", "bag", "scarf", "belt"],
        tr: ["Gitmeden önce bunlara bir bak", "Çok satanlar burada — kodun da hazır.", "Bugüne özel %10 indirim", "Yine de çık"],
        en: ["Before you go, take a look", "Our best sellers — and a code for you.", "10% off — today only", "Leave anyway"],
    },
    cart: {
        code: "SEPET5",
        goods: ["dress", "belt"],
        tr: ["Sepetin seni bekliyor", "Siparişini şimdi tamamla, %5 bizden.", "Sepete özel %5 indirim"],
        en: ["Your cart is waiting", "Finish your order now and take 5% off.", "5% off your cart"],
    },
    added: {
        code: "IKINCI15",
        goods: ["belt", "bag", "scarf"],
        tr: ["Bununla iyi gider", "Elbisenle birlikte al, ikincisinde %15 indirim.", "İkinci üründe %15 indirim"],
        en: ["Goes well with it", "Take one with your dress — 15% off the second.", "15% off the second item"],
    },
};

// The countdown: the campaign ends tonight, or the visitor has 15 minutes.
const CLOCK: Record<Settings["dEnds"], { code: string; tr: string[]; en: string[] }> = {
    date: {
        code: "BUGUN20",
        tr: ["Kampanya bu gece bitiyor", "Tüm ürünlerde %20 indirim.", "Alışverişe başla", "Kampanya bitti"],
        en: ["The sale ends tonight", "20% off everything.", "Shop the sale", "The sale is over"],
    },
    minutes: {
        code: "SEPET5",
        tr: ["Sepetine özel %5", "Kod 15 dakika geçerli.", "Sepete git", "Süre doldu"],
        en: ["5% off your cart", "The code is good for 15 minutes.", "Go to cart", "Time is up"],
    },
};

const TAB = { wheel: ["Çarkı çevir", "Spin the wheel"], scratch: ["Kartını kazı", "Scratch your card"], gift: ["Hediyeni seç", "Pick your gift"], memory: ["Kartları çevir", "Turn the cards"] };

// The announcement: a new collection, a word of trust, free shipping, an ad's welcome.
const BANNER =
    "data:image/svg+xml," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd43b"/><stop offset="1" stop-color="#ff922b"/></linearGradient></defs><rect width="800" height="500" fill="url(#s)"/><circle cx="560" cy="190" r="110" fill="#fff3bf"/><path d="M0 330Q200 280 400 330T800 330V500H0Z" fill="#4dabf7"/><path d="M0 380Q200 340 400 380T800 380V500H0Z" fill="#228be6"/><path d="M0 440Q200 410 400 440T800 440V500H0Z" fill="#1971c2"/><g fill="#e8590c"><path d="M150 300l40-120 40 120z"/><rect x="186" y="170" width="8" height="140" fill="#862e9c"/></g></svg>',
    );
type Notice = "summer" | "trust" | "shipping" | "ad";
const NOTICES: Record<Notice, { code?: string; tr: (string | null)[]; en: (string | null)[] }> = {
    summer: {
        code: "YAZ40",
        tr: ["%40'a varan indirim", "Yaz koleksiyonu geldi", "Keten, hasır, ipek — yeni sezonun hepsi burada.", "Koleksiyonu gör"],
        en: ["Up to 40% off", "The summer collection is here", "Linen, straw, silk — the whole new season.", "Shop the collection"],
    },
    trust: {
        tr: [null, "Güvenle alışveriş", "Kargo bedava, 14 gün içinde koşulsuz iade, 256-bit SSL ile korunan ödeme.", "Ödemeye dön"],
        en: [null, "Shop with peace of mind", "Free shipping, returns within 14 days, payment protected with 256-bit SSL.", "Back to payment"],
    },
    shipping: {
        tr: ["1.000 TL üzeri", "Kargo bizden", "Sepetine birkaç ürün daha ekle, kargo ücretsiz olsun.", "Alışverişe devam et"],
        en: ["Over ₺1,000", "Shipping is on us", "Add a few more things and shipping is free.", "Keep shopping"],
    },
    ad: {
        code: "REKLAM15",
        tr: ["%15 indirim", "Reklamdan gelene özel", "İlk siparişinde bu kodu kullan.", "Ürünlere bak"],
        en: ["15% off", "For our ad's visitors", "Use this code on your first order.", "See the products"],
    },
};
const WIPE = ["Görmek için sil", "Wipe to see"];
// A photo kept with the static example, 4:5 — from Unsplash, as the stories example's.
const file = (url: URL, width: number) => `${url.href} ${width}w`;
const PHOTO = {
    src: new URL("../../static/media/sea.jpg", import.meta.url).href,
    srcset: [
        file(new URL("../../static/media/sea-360.jpg", import.meta.url), 360),
        file(new URL("../../static/media/sea-540.jpg", import.meta.url), 540),
        file(new URL("../../static/media/sea.jpg", import.meta.url), 720),
    ].join(", "),
    sizes: "(min-width: 40rem) 29rem, 100vw",
    sources: [
        {
            type: "image/avif",
            srcset: [
                file(new URL("../../static/media/sea-360.avif", import.meta.url), 360),
                file(new URL("../../static/media/sea-540.avif", import.meta.url), 540),
                file(new URL("../../static/media/sea-720.avif", import.meta.url), 720),
            ].join(", "),
            sizes: "(min-width: 40rem) 29rem, 100vw",
        },
    ],
    width: 720,
    height: 900,
};

// The top bar: free shipping, a code, easy returns — a clock to tonight.
const BAR = {
    tr: [{ text: "1.000 TL üzeri kargo bedava", href: "#shipping" }, { text: "İlk siparişine %10:", code: "MERHABA10" }, "14 gün içinde kolay iade"],
    en: [{ text: "Free shipping over ₺1,000", href: "#shipping" }, { text: "10% off your first order:", code: "HELLO10" }, "Easy returns within 14 days"],
};

// The app: a QR on a computer, the store's button on a phone.
const APP = {
    tr: ["100 TL indirim", "Uygulamadaki ilk siparişine", "Uygulamayı indir, bu kodu ilk siparişinde kullan."],
    en: ["₺100 off", "Your first order in the app", "Get the app and use this code on your first order."],
};

// The tab's title while the visitor is elsewhere.
const AWAY = {
    tr: ["🛍️ Sepetin seni bekliyor", "%10 indirim seni bekliyor"],
    en: ["🛍️ Your cart is waiting", "10% off inside"],
};
const GIFT_ICON = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🎁</text></svg>');

const LIMIT = "in-practice-limit";
function ago(at: number) {
    const m = Math.round((Date.now() - at) / 60000);
    return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
}

// --- The site's server, played here: a prize by weight, a code. ---
function pick(from = PRIZES) {
    let n = Math.random() * from.reduce((t, p) => t + p.weight, 0);
    return from.find((p) => (n -= p.weight) < 0) ?? from[0];
}
const code = () => Array.from({ length: 9 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

// --- Settings: kept in this browser. ---
const KEY = "pg-example-promo-in-practice";
const DEFAULTS: Settings = { lang: "tr", layout: "side", asks: "phone", logo: "logo", sLayout: "modal", sAsks: "email", sImage: "image", xLayout: "modal", xTiles: "one", xAsks: "email", tSide: "right", tOpens: "signup", tAfter: "tab", cCorner: "bottom-left", cKind: "returning", cAfter: "tab", gPlace: "cart", gSteps: "tiers", pLayout: "modal", pKind: "back", pAdd: "add", dPlace: "inline", dEnds: "date", dWith: "code", bLayout: "modal", bBoxes: "3", bAsks: "email", mLayout: "modal", mPairs: "3", mAsks: "email", nLayout: "modal", nPicture: "photo", nRatio: "own", nFog: "fog", nWith: "code", rPlace: "fixed", rMessages: "three", rClock: "tonight", aLayout: "modal", aDevice: "auto", wWords: "two", wIcon: "gift", fVisit: "1", fClose: "1", fOrder: "never", eWhen: "exit" };

function Choice<K extends keyof Settings>({ label, name, options, s, set }: { label: string; name: K; options: [Settings[K], string][]; s: Settings; set: (s: Settings) => void }) {
    return (
        <div className="setting">
            <span>{label}</span>
            <div className="choice" role="group" aria-label={label}>
                {options.map(([value, text]) => (
                    <button key={value} type="button" aria-pressed={s[name] === value} onClick={() => set({ ...s, [name]: value })}>
                        {text}
                    </button>
                ))}
            </div>
        </div>
    );
}

/* The table in grey: for each scenario, its lines in the two languages — on a
   narrow table, on a wide one — and its buttons' widths, in rem. */
const LINES: [[number, number], [number, number], number[]][] = [
    [[3, 2], [3, 3], [7.25, 15.19, 12.06, 11.94]],
    [[2, 1], [2, 2], [7.25, 11.56]],
    [[4, 3], [4, 3], [7.25, 15.19, 12.06]],
    [[3, 2], [3, 2], [13.56, 16.81, 11.56]],
    [[3, 2], [3, 2], [16.81, 11.94, 11.63]],
    [[4, 3], [4, 3], [11.81, 11.56]],
    [[3, 2], [3, 2], [15.19, 11.56]],
    [[3, 2], [3, 2], [16.81]],
    [[2, 2], [2, 2], [15.19, 11.56]],
    [[1, 1], [2, 1], [15.19]],
    [[2, 2], [2, 2], [13.56, 11.81]],
    [[2, 1], [2, 1], [7.25, 11.56]],
    [[3, 2], [3, 3], [7.25, 11.94]],
    [[3, 2], [2, 2], [7.25, 11.81]],
    [[2, 2], [3, 2], [9.25, 11.63, 12.06, 12.56, 14.13]],
    [[3, 2], [3, 2], [7.25, 12.69]],
    [[1, 1], [1, 1], [15.19, 7.25]],
    [[3, 2], [3, 2], [15.19, 12.06]],
];

/* The formats, each with its settings and a button; the helpers; the table of
   scenarios. A button pressed before the campaigns are here is kept: its window
   opens as they come. */
export function Campaigns({ data }: { data: CampaignData | null }) {
    const [s, setS] = useState<Settings>(DEFAULTS);
    const open = useRef<PromoHandle | null>(null);
    const tab = useRef<TabHandle | null>(null);
    const corner = useRef<TabHandle | null>(null);
    const goal = useRef<GoalHandle | null>(null);
    const cart = useRef<HTMLDivElement>(null);
    const clock = useRef<TabHandle | null>(null);
    const spot = useRef<HTMLDivElement>(null);
    const bar = useRef<TabHandle | null>(null);
    const sample = useRef(false);
    const building = useRef(false);
    const away = useRef<{ remove: () => void } | null>(null);
    const [awayOn, setAwayOn] = useState(false);
    // What the frequency rules said last, and what is kept so far.
    const [limit, setLimit] = useState("Shown 0× in this visit · closed: never · ordered: no.");
    // The trigger set, and what it said last; who the visitor is.
    const stopTrigger = useRef<(() => void) | null>(null);
    const [triggerSays, setTriggerSays] = useState("Not set.");
    const [visitor, setVisitor] = useState("This visitor: visit 1 · page 1 of this visit · from no link · computer.");
    // The cart here is a number; on a site, the cart's own.
    const [total, setTotal] = useState(0);

    // What this browser keeps is read once the page is there: the server does not
    // know it, and its HTML must match the first render.
    useLayoutEffect(() => {
        try {
            setS({ ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") });
        } catch {}
    }, []);

    // For what opens later: a trigger, a press before they were here.
    const campaigns = useRef<CampaignData | null>(null);
    const early = useRef<(() => void) | null>(null);
    useLayoutEffect(() => {
        campaigns.current = data;
        if (!data) return;
        early.current?.();
        early.current = null;
    }, [data]);
    const press = (run: () => void) => {
        if (campaigns.current) run();
        else early.current = run;
    };
    const first = () => campaigns.current!.scenarios[0];

    useEffect(() => {
        // A route change takes the open wheel with it.
        return () => {
            open.current?.close();
            tab.current?.remove();
            corner.current?.remove();
            goal.current?.remove();
            clock.current?.remove();
            bar.current?.remove();
            away.current?.remove();
            stopTrigger.current?.();
        };
    }, []);

    // A setting changed: the top bar again, as set.
    useEffect(() => {
        if (bar.current?.element.isConnected) topBar();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [s.rPlace, s.rMessages, s.rClock, s.lang]);

    // A setting changed: the tab's title again, as set.
    useEffect(() => {
        if (awayOn) turnAway();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [s.wWords, s.wIcon, s.lang]);

    useEffect(() => {
        paintLimit();
        paintVisitor();
    }, []);

    // A setting changed: the countdown again, as set.
    // Before the paint: in the grey's place.
    useLayoutEffect(() => {
        if (!data) return;
        if (s.dPlace === "inline" || clock.current?.element.isConnected) countdown();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data, s.dPlace, s.dEnds, s.dWith, s.lang]);

    // A setting changed: the bar again, as set.
    useLayoutEffect(() => {
        if (!data) return;
        if (s.gPlace === "cart" || goal.current?.element.isConnected) cartGoal();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data, s.gPlace, s.gSteps, s.lang]);
    // Out of the top bar: its free shipping message comes back.
    useEffect(() => {
        if (s.gPlace !== "bar" && bar.current?.element.isConnected) topBar();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [s.gPlace]);
    // The cart changed: the bar follows — or comes, when it is not there.
    useEffect(() => {
        if (goal.current?.element.isConnected) goal.current.update(total);
        else if (total) cartGoal();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [total]);

    function set(next: Settings) {
        setS(next);
        try {
            localStorage.setItem(KEY, JSON.stringify(next));
        } catch {}
    }

    function showWheel(scenario: Scenario) {
        const t = TEXT[s.lang];
        const i = s.lang === "tr" ? 0 : 1;
        open.current = openWheel({
            id: "in-practice-" + scenario.id,
            layout: scenario.layout ?? s.layout,
            title: scenario.wheel![i],
            text: t.text,
            button: t.button,
            logo: s.logo === "logo" ? LOGO : undefined,
            segments: PRIZES.map((p) => ({ id: p.id, label: p[s.lang][0] })),
            fields:
                s.asks === "phone"
                    ? [
                          { name: "name", label: t.name },
                          { name: "phone", label: t.phone, placeholder: t.phoneHint, type: "tel", pattern: "[0-9 ]{10,14}" },
                      ]
                    : [{ name: "email", label: t.email, type: "email" }],
            consents: [
                { name: "kvkk", html: t.kvkk, required: true },
                { name: "etk", html: t.etk },
            ],
            labels: t.labels,
            // In a store: fetch("/api/wheel", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json())
            spin: async () => {
                await ask();
                const p = pick();
                return { segment: p.id, title: p[s.lang][1], text: p[s.lang][2], code: p.lose ? undefined : code() };
            },
            onClose: (r) => {
                open.current = null;
                left(r, "wheel", scenario);
            },
        });
    }

    function showSignup(scenario: Scenario) {
        const t = TEXT[s.lang];
        const [offer, title, text] = scenario.signup![s.lang === "tr" ? 0 : 1];
        open.current = openSignup({
            id: "in-practice-signup-" + scenario.id,
            layout: s.sLayout,
            offer,
            title,
            text,
            image: s.sImage === "image" ? ask(GIFT) : undefined,
            fields: [
                { name: "email", label: t.email, type: "email" },
                ...(s.sAsks === "both" ? [{ name: "phone", label: t.phoneOptional, type: "tel" as const, pattern: "[0-9 ]{10,14}", required: false }] : []),
            ],
            consents: [
                { name: "kvkk", html: t.kvkk, required: true },
                { name: "etk", html: t.etk },
            ],
            decline: t.decline,
            labels: t.labels,
            // In a store: fetch("/api/signup", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json())
            submit: async () => {
                await ask();
                return { title: t.ready[0], text: t.ready[1], code: code() };
            },
            onClose: (r) => {
                open.current = null;
                left(r, "signup", scenario);
            },
        });
    }

    function showScratch(scenario: Scenario) {
        const t = TEXT[s.lang];
        const [title, text] = scenario.scratch![s.lang === "tr" ? 0 : 1];
        const tiles = scenario.tiles ?? (s.xTiles === "three" ? 3 : 1);
        const label = (p: Prize) => p[s.lang][0].replace("\n", " ");
        // After an order the store knows the visitor: no form.
        const asks = s.xAsks === "email" && scenario.scratchAsks !== false;
        open.current = openScratch({
            id: "in-practice-scratch-" + scenario.id,
            layout: s.xLayout,
            tiles,
            title,
            text,
            fields: asks ? [{ name: "email", label: t.email, type: "email" }] : [],
            consents: asks
                ? [
                      { name: "kvkk", html: t.kvkk, required: true },
                      { name: "etk", html: t.etk },
                  ]
                : [],
            labels: t.labels,
            // In a store: fetch("/api/scratch", { method: "POST" }).then((r) => r.json())
            scratch: async () => {
                await ask();
                const p = pick();
                // Three to match: a win, three alike; no win, three apart.
                const reveal =
                    tiles > 1 && p.lose
                        ? PRIZES.filter((x) => !x.lose)
                              .sort(() => Math.random() - 0.5)
                              .slice(0, tiles)
                              .map(label)
                        : label(p);
                // A win with a form: the code waits for it.
                if (asks && !p.lose) return { segment: p.id, title: p[s.lang][1], text: t.claimText, win: true, reveal };
                return { title: p[s.lang][1], text: p[s.lang][2], code: p.lose ? undefined : code(), reveal };
            },
            // In a store: fetch("/api/scratch/claim", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json())
            claim: async (values, prize) => {
                await ask();
                const p = PRIZES.find((x) => x.id === prize.segment) ?? PRIZES[0];
                return { title: p[s.lang][1], text: p[s.lang][2], code: code() };
            },
            onClose: (r) => {
                open.current = null;
                left(r, "scratch", scenario);
            },
        });
    }

    const show: Record<string, (sc: Scenario) => void> = {
        wheel: showWheel,
        signup: showSignup,
        scratch: showScratch,
        gift: showGifts,
        memory: showMemory,
        notice: (sc) => showNotice(sc.notice ?? "summer"),
        bar: () => topBar(),
        app: () => showApp(),
        tab: (sc) => leaveTab(sc.signup ? "signup" : "wheel", sc),
        corner: cornerCard,
        products: (sc) => showPicks(sc.id as Settings["pKind"]),
        // From the table: across the top — the cart's minutes, or the campaign's night.
        countdown: (sc) => countdown(sc.id === "cart" ? "minutes" : "date", s.dPlace === "inline" ? "top" : s.dPlace),
        // From the table: something in the cart, the bar across the top.
        shipping: (sc) => {
            const now = total || 750;
            setTotal(now);
            cartGoal(s.gPlace === "cart" ? "top" : s.gPlace, sc.goalTiers, now);
        },
    };

    // The cart goal bar: free shipping, or tiers on the way.
    function cartGoal(place = s.gPlace, tiers = s.gSteps === "tiers", now = total) {
        // In the top bar: a bar of its own — it brings the goal with it.
        if (place === "bar" && !building.current) return topBar(now, false);
        const t = TEXT[s.lang];
        const steps = [{ at: 1000, label: t.goals[0] }];
        if (tiers) steps.push({ at: 2000, label: t.goals[1] }, { at: 3000, label: t.goals[2] });
        goal.current = showCartGoal({
            id: "in-practice-goal",
            total: now,
            steps,
            target: place === "cart" ? (cart.current ?? undefined) : undefined,
            place: place === "cart" ? undefined : place,
            bar: "in-practice-bar",
            format: t.money,
            labels: t.labels,
        });
    }

    // The corner card: a code, a product, or a word of trust.
    function cornerCard(scenario: Scenario) {
        const t = TEXT[s.lang];
        const [badge, title, text] = scenario.corner![s.lang === "tr" ? 0 : 1];
        const kind = scenario.cornerKind;
        const product = kind === "dress" || kind === "belt";
        corner.current = showCorner({
            id: "in-practice-corner",
            corner: s.cCorner,
            badge,
            title,
            text,
            code: scenario.cornerCode,
            image: product ? ask("data:image/svg+xml," + encodeURIComponent(PICTURES[kind])) : undefined,
            action: product ? { label: t.cornerAction[kind === "belt" ? 0 : 1], href: "#" } : undefined,
            tab: s.cAfter === "tab" ? badge : undefined,
            labels: t.labels,
        });
    }

    function countdown(kind = s.dEnds, place = s.dPlace) {
        const c = CLOCK[kind];
        const [title, text, action, ended] = c[s.lang];
        const tonight = new Date();
        tonight.setHours(23, 59, 59, 999);
        clock.current = showCountdown({
            id: "in-practice-countdown",
            until: kind === "date" ? tonight : undefined,
            minutes: kind === "minutes" ? 15 : undefined,
            title,
            text,
            code: s.dWith === "code" ? c.code : undefined,
            action: s.dWith === "action" ? { label: action, href: "#sale" } : undefined,
            target: place === "inline" ? (spot.current ?? undefined) : undefined,
            place: place === "inline" ? undefined : place,
            ended,
            labels: TEXT[s.lang].labels,
        });
    }

    function showPicks(kind: Settings["pKind"]) {
        const t = TEXT[s.lang];
        const p = PICKS[kind];
        const [title, text, offer, leave] = p[s.lang];
        open.current = openPicks({
            layout: s.pLayout,
            title,
            text,
            coupon: { code: p.code, text: offer },
            // Not here yet: the window opens now, grey where they come.
            placeholders: p.goods.length,
            products: ask(p.goods.map((g) => ({
                name: GOODS[g][s.lang][0],
                badge: GOODS[g][s.lang][1],
                price: t.money(GOODS[g].price),
                was: GOODS[g].was ? t.money(GOODS[g].was!) : undefined,
                image: "data:image/svg+xml," + encodeURIComponent(PICTURES[g]),
                href: "#" + g,
            }))),
            // The site's cart: here, the goal bar's.
            onAdd:
                s.pAdd === "add"
                    ? async (product, i) => {
                          await ask();
                          setTotal((n) => n + GOODS[p.goods[i]].price);
                      }
                    : undefined,
            // On a site: history.back().
            leave: leave ? { label: leave, onClick: () => {} } : undefined,
            labels: t.labels,
            onClose: () => (open.current = null),
        });
    }

    // Gift boxes: the chosen one's prize first, then what the others held.
    function showGifts(scenario: Scenario) {
        const t = TEXT[s.lang];
        const [title, text] = (scenario.gift ?? first().gift)![s.lang === "tr" ? 0 : 1];
        const boxes = Number(s.bBoxes);
        const label = (p: Prize) => p[s.lang][0].replace("\n", " ");
        const asks = s.bAsks === "email";
        open.current = openGifts({
            id: "in-practice-gifts-" + scenario.id,
            layout: s.bLayout,
            boxes,
            title,
            text,
            fields: asks ? [{ name: "email", label: t.email, type: "email" }] : [],
            consents: asks
                ? [
                      { name: "kvkk", html: t.kvkk, required: true },
                      { name: "etk", html: t.etk },
                  ]
                : [],
            labels: t.labels,
            // In a store: fetch("/api/gifts", { method: "POST" }).then((r) => r.json())
            open: async () => {
                await ask();
                const p = pick();
                const others = PRIZES.filter((x) => x !== p && !x.lose)
                    .sort(() => Math.random() - 0.5)
                    .slice(0, boxes - 1)
                    .map(label);
                const reveal = [label(p), ...others];
                if (asks && !p.lose) return { segment: p.id, title: p[s.lang][1], text: t.claimText, win: true, reveal };
                return { title: p[s.lang][1], text: p[s.lang][2], code: p.lose ? undefined : code(), reveal };
            },
            claim: async (values, prize) => {
                await ask();
                const p = PRIZES.find((x) => x.id === prize.segment) ?? PRIZES[0];
                return { title: p[s.lang][1], text: p[s.lang][2], code: code() };
            },
            onClose: (r) => {
                open.current = null;
                left(r, "gift", scenario);
            },
        });
    }

    // Memory cards: the prize first, then the other campaigns on the cards.
    function showMemory(scenario: Scenario) {
        const t = TEXT[s.lang];
        const [title, text] = (scenario.memory ?? first().memory)![s.lang === "tr" ? 0 : 1];
        const pairs = Number(s.mPairs);
        const label = (p: Prize) => p[s.lang][0].replace("\n", " ");
        const asks = s.mAsks === "email";
        open.current = openMemory({
            id: "in-practice-memory-" + scenario.id,
            layout: s.mLayout,
            pairs,
            title,
            text,
            fields: asks ? [{ name: "email", label: t.email, type: "email" }] : [],
            consents: asks
                ? [
                      { name: "kvkk", html: t.kvkk, required: true },
                      { name: "etk", html: t.etk },
                  ]
                : [],
            labels: t.labels,
            // In a store: fetch("/api/memory", { method: "POST" }).then((r) => r.json())
            open: async () => {
                await ask();
                // A game of pairs: always a win.
                const wins = PRIZES.filter((x) => !x.lose);
                const p = pick(wins);
                const others = wins
                    .filter((x) => x !== p)
                    .sort(() => Math.random() - 0.5)
                    .slice(0, pairs - 1)
                    .map(label);
                const reveal = [label(p), ...others];
                if (asks) return { segment: p.id, title: p[s.lang][1], text: t.claimText, win: true, reveal };
                return { title: p[s.lang][1], text: p[s.lang][2], code: code(), reveal };
            },
            claim: async (values, prize) => {
                await ask();
                const p = PRIZES.find((x) => x.id === prize.segment) ?? PRIZES[0];
                return { title: p[s.lang][1], text: p[s.lang][2], code: code() };
            },
            onClose: (r) => {
                open.current = null;
                left(r, "memory", scenario);
            },
        });
    }

    function showNotice(kind: Notice, extra: { id?: string; title?: string; text?: string; onClose?: () => void } = {}) {
        const n = NOTICES[kind];
        const [offer, title, text, action] = n[s.lang];
        const withCode = s.nWith === "code" && n.code;
        open.current = openNotice({
            layout: s.nLayout,
            image: s.nPicture === "none" ? undefined : ask(s.nPicture === "photo" ? PHOTO : BANNER),
            imageAlt: s.nPicture === "photo" ? (s.lang === "tr" ? "Yukarıdan dalgalar" : "Waves from above") : undefined,
            // Its own shape, said here: the box has it before the picture comes.
            imageRatio: s.nRatio === "own" ? (s.nPicture === "photo" ? "4 / 5" : "8 / 5") : undefined,
            wipe: s.nFog === "fog" ? WIPE[s.lang === "tr" ? 0 : 1] : undefined,
            offer: offer ?? undefined,
            title: title!,
            text: text!,
            code: withCode ? n.code : undefined,
            action: withCode ? undefined : { label: action!, href: "#" + kind },
            labels: TEXT[s.lang].labels,
            ...extra,
            onClose: () => {
                open.current = null;
                extra.onClose?.();
            },
        });
    }

    // From the cart goal bar: no clock — the countdown is a format of its own.
    function topBar(now = total, clock = s.rClock === "tonight") {
        const m = BAR[s.lang];
        const t = TEXT[s.lang];
        const tonight = new Date();
        tonight.setHours(23, 59, 59, 999);
        // With the cart goal in it, the goal says the free shipping: the
        // cart's own when the cart goal bar is set to the top bar; else a
        // sample — how the goal sits among the messages.
        const withGoal = s.gPlace === "bar" || s.rMessages === "goal";
        sample.current = withGoal && s.gPlace !== "bar";
        bar.current = showBar({
            id: "in-practice-bar",
            place: s.rPlace,
            messages: (s.rMessages === "one" ? [m[0]] : m).filter((x) => !withGoal || x !== m[0]),
            until: clock ? tonight : undefined,
            labels: t.labels,
        });
        if (withGoal && !sample.current) {
            building.current = true;
            cartGoal("bar", undefined, now);
            building.current = false;
        } else if (withGoal) showCartGoal({ id: "in-practice-bar-goal", total: 550, steps: [{ at: 1000, label: t.goals[0] }], place: "bar", bar: "in-practice-bar", format: t.money, labels: t.labels });
    }

    function showApp() {
        const [offer, title, text] = APP[s.lang];
        open.current = openApp({
            layout: s.aLayout,
            device: s.aDevice === "auto" ? undefined : s.aDevice,
            offer,
            title,
            text,
            url: "https://example.com/app",
            ios: "https://apps.apple.com/",
            android: "https://play.google.com/store/apps",
            code: "APP100",
            labels: TEXT[s.lang].labels,
            onClose: () => (open.current = null),
        });
    }

    function turnAway() {
        away.current?.remove();
        const words = AWAY[s.lang];
        away.current = showAwayTitle({ messages: s.wWords === "two" ? words : words[0], icon: s.wIcon === "gift" ? GIFT_ICON : undefined });
        setAwayOn(true);
    }

    // How often: the rules as set, and what is kept so far.
    function paintLimit(why = "") {
        const seen = getPromoSeen(LIMIT);
        setLimit((why ? why + " " : "") + `Shown ${seen.shown}× in this visit · closed: ${seen.closed ? ago(seen.closed) : "never"} · ordered: ${seen.ordered ? "yes" : "no"}.`);
    }
    function tryLimit() {
        const r = { perVisit: Number(s.fVisit), daysAfterClose: Number(s.fClose), afterOrder: s.fOrder === "still" };
        if (shouldShowPromo(LIMIT, r)) {
            showNotice("summer", {
                id: LIMIT,
                title: s.lang === "tr" ? "Kurallar izin verdi" : "The rules let it show",
                text: s.lang === "tr" ? "Kapat ve yeniden dene: ayarlara göre açılır ya da açılmaz." : "Close it and try again: it opens, or not, as set.",
                onClose: () => paintLimit(),
            });
            paintLimit();
            return;
        }
        const seen = getPromoSeen(LIMIT);
        paintLimit(
            seen.ordered && !r.afterOrder
                ? "Not shown: the visitor ordered."
                : r.perVisit && seen.shown >= r.perVisit
                  ? `Not shown: ${r.perVisit === 1 ? "once" : "twice"} in a visit is the limit.`
                  : `Not shown: closed, it waits ${r.daysAfterClose === 1 ? "a day" : "a week"}.`,
        );
    }
    function startOver() {
        forgetPromo();
        paintLimit();
        paintVisitor();
    }

    // Triggers: each waits for its moment, then opens its scenario's format.
    const SC = (id: string) => campaigns.current!.scenarios.find((sc) => sc.id === id)!;
    const WHEN: Record<Settings["eWhen"], [string, (cb: () => void) => () => void, () => void, string]> = {
        exit: ["About to leave", whenExitIntent, () => showSignup(SC("exit")), "Move the pointer out of the top of the window — on a phone, read down the page and flick back up, or leave the tab for 5 s."],
        idle: ["Idle, 10 s", (cb) => whenIdle(cb, { seconds: 10 }), () => cornerCard(SC("idle")), "Touch nothing for 10 seconds."],
        scroll: ["Half the page", (cb) => whenScrolled(cb, { percent: 50 }), () => showSignup(SC("first")), "Scroll past half of the page."],
        time: ["10 s on the page", (cb) => whenTimeOnPage(cb, { seconds: 10 }), () => showWheel(SC("first")), "Stay 10 seconds on the page, in view."],
        back: ["The back button", whenBackButton, () => showPicks("back"), "Tap the page once, then press the browser's back button."],
    };
    function armTrigger() {
        stopTrigger.current?.();
        const [name, when, open, how] = WHEN[s.eWhen];
        setTriggerSays("Waiting. " + how);
        stopTrigger.current = when(() => {
            setTriggerSays(`Fired: ${name}, at ${new Date().toLocaleTimeString()}.`);
            stopTrigger.current = null;
            press(open);
        });
    }
    function paintVisitor() {
        const v = getPromoVisitor();
        setVisitor(`This visitor: visit ${v.visits} · page ${v.pages} of this visit · from ${v.source ?? v.referrer ?? "no link"} · ${v.device}.`);
    }

    // The side tab: the offer, or a word for the window it opens.
    function leaveTab(kind: "wheel" | "signup" | "scratch" | "gift" | "memory", scenario: Scenario) {
        const i = s.lang === "tr" ? 0 : 1;
        tab.current = showTab({
            id: "in-practice-tab",
            label: kind === "signup" ? scenario.signup![i][0] : TAB[kind][i],
            side: s.tSide,
            labels: TEXT[s.lang].labels,
            onOpen: () => show[kind](scenario),
        });
    }
    // Closed without a code: the offer waits on the edge.
    function left(result: PromoResult | null, kind: "wheel" | "signup" | "scratch" | "gift" | "memory", scenario: Scenario) {
        if (!result && s.tAfter === "tab") leaveTab(kind, scenario);
    }

    return (
        <>
            <Choice label="Pencerelerin dili · The windows speak" name="lang" s={s} set={set} options={[["tr", "Türkçe"], ["en", "English"]]} />

            <section>
                <h2>Biçimler · Formats</h2>
                <p>Thirteen, each with its settings — and, after them, three helpers: when to show, the tab's title, and how often.</p>
            </section>

            <article className="card">
                <div>
                    <h3>Çark · The wheel</h3>
                    <p>
                        A form, a spin, a code to copy. The wheel stops where the site says — <code>spin</code> asks its server for the prize and the code; this page stands in for one.
                    </p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="layout" s={s} set={set} options={[["side", "Side"], ["modal", "Modal"], ["sheet", "Sheet"]]} />
                    <Choice label="İstenen bilgi · Asks for" name="asks" s={s} set={set} options={[["phone", "Name and phone"], ["email", "E-mail"]]} />
                    <Choice label="Ortada · In the middle" name="logo" s={s} set={set} options={[["logo", "A logo"], ["none", "Nothing"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => press(() => showWheel(first()))}>
                        Show the wheel
                    </button>
                    <button type="button" className="button secondary" onClick={startOver}>
                        Start over
                    </button>
                </div>
                <p className="note">
                    Each visitor spins once: the result is kept in this browser, and the wheel opened again shows the same code. Start over forgets it. On a narrow screen every layout opens as a sheet.
                </p>
            </article>

            <article className="card">
                <div>
                    <h3>Form karşılığı kod · The sign-up code</h3>
                    <p>
                        An offer, a short form, a code to copy — and a way to say no. <code>submit</code> sends the form to the site, which makes the code; this page stands in for one.
                    </p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="sLayout" s={s} set={set} options={[["modal", "Modal"], ["sheet", "Sheet"]]} />
                    <Choice label="İstenen bilgi · Asks for" name="sAsks" s={s} set={set} options={[["email", "E-mail"], ["both", "E-mail and phone"]]} />
                    <Choice label="Görsel · A picture" name="sImage" s={s} set={set} options={[["image", "Beside the form"], ["none", "None"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => press(() => showSignup(first()))}>
                        Show the form
                    </button>
                    <button type="button" className="button secondary" onClick={startOver}>
                        Start over
                    </button>
                </div>
                <p className="note">
                    One code a visitor, as with the wheel: opened again, it shows the code it gave. The phone is optional when asked with the e-mail. On a narrow screen it opens as a sheet, the picture a band across the top.
                </p>
            </article>

            <article className="card">
                <div>
                    <h3>Kazı kartı · The scratch card</h3>
                    <p>
                        A card to scratch with a finger or the mouse — one, or three to match. The card comes first; a win asks for the e-mail, then gives the code. What is under the foil comes from the site: <code>scratch</code> asks its server, <code>claim</code> sends the code.
                    </p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="xLayout" s={s} set={set} options={[["modal", "Modal"], ["sheet", "Sheet"]]} />
                    <Choice label="Kart · The card" name="xTiles" s={s} set={set} options={[["one", "One"], ["three", "Three to match"]]} />
                    <Choice label="İstenen bilgi · Asks for" name="xAsks" s={s} set={set} options={[["email", "E-mail"], ["none", "Nothing"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => press(() => showScratch(first()))}>
                        Show the scratch card
                    </button>
                    <button type="button" className="button secondary" onClick={startOver}>
                        Start over
                    </button>
                </div>
                <p className="note">
                    Half the foil off, the rest goes by itself; "Reveal it all" opens it with a key or a tap. Three alike win. A loss asks for nothing. One card a visitor, kept like the others — closed before the form, it opens again scratched, the form waiting. After an order the store knows the visitor: no form there.
                </p>
            </article>

            <article className="card">
                <div>
                    <h3>Kenar sekmesi · The side tab</h3>
                    <p>
                        A word on the edge of the screen that opens a window — and, here, what a closed window leaves behind when the visitor took no code: the offer stays a press away.
                    </p>
                </div>
                <div className="settings">
                    <Choice label="Kenar · Edge" name="tSide" s={s} set={set} options={[["right", "Right"], ["left", "Left"]]} />
                    <Choice label="Açtığı · Opens" name="tOpens" s={s} set={set} options={[["signup", "The sign-up code"], ["wheel", "The wheel"], ["scratch", "The scratch card"]]} />
                    <Choice label="Kodsuz kapanınca · Closed with no code" name="tAfter" s={s} set={set} options={[["tab", "Leaves a tab"], ["none", "Leaves nothing"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => press(() => leaveTab(s.tOpens, first()))}>
                        Show the tab
                    </button>
                    <button type="button" className="button secondary" onClick={() => tab.current?.remove()}>
                        Take it away
                    </button>
                </div>
                <p className="note">
                    Pressed, the tab opens its window and goes; its × takes it away. One tab at a time here — a new one takes the old one's place.
                </p>
            </article>

            <article className="card">
                <div>
                    <h3>Köşe kartı · The corner card</h3>
                    <p>A small card in a corner — an offer with its code, a product, a word of trust. Not a window: the page stays free under it.</p>
                </div>
                <div className="settings">
                    <Choice label="Köşe · Corner" name="cCorner" s={s} set={set} options={[["bottom-left", "Bottom left"], ["bottom-right", "Bottom right"]]} />
                    <Choice label="Gösterdiği · Shows" name="cKind" s={s} set={set} options={[["returning", "A code"], ["product", "A product"], ["checkout", "A word of trust"]]} />
                    <Choice label="Kapanınca · Closed" name="cAfter" s={s} set={set} options={[["tab", "Folds into a tab"], ["none", "Goes"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => press(() => cornerCard(SC(s.cKind)))}>
                        Show the corner card
                    </button>
                    <button type="button" className="button secondary" onClick={() => corner.current?.remove()}>
                        Take it away
                    </button>
                </div>
                <p className="note">Folded, the card waits as a side tab on its edge; pressed, it comes back. A narrow screen puts it across the bottom.</p>
            </article>

            <article className="card">
                <div>
                    <h3>Kargo çubuğu · The cart goal bar</h3>
                    <p>What is left to free shipping or the next discount, and a bar filling towards it. One goal or tiers; in the cart drawer, or across the page. The cart changes, the bar follows.</p>
                </div>
                <div className="settings">
                    <Choice label="Yeri · Place" name="gPlace" s={s} set={set} options={[["cart", "In the cart"], ["top", "Top of the page"], ["bottom", "Bottom of the page"], ["bar", "In the top bar"]]} />
                    <Choice label="Hedefler · Goals" name="gSteps" s={s} set={set} options={[["one", "Free shipping"], ["tiers", "Tiers"]]} />
                </div>
                <div className="shop">
                    <ul className="products" aria-busy={!data} aria-label={data ? undefined : "Loading the products"}>
                        {!data &&
                            [0, 1, 2].map((i) => (
                                <li key={i} aria-hidden>
                                    <span data-pg-skeleton="text" />
                                    <span data-pg-skeleton="text" />
                                    <span data-pg-skeleton="" />
                                </li>
                            ))}
                        {data?.products.map(([name, price]) => (
                            <li key={name}>
                                <span>{name}</span>
                                <span>{TEXT[s.lang].money(price)}</span>
                                <button type="button" className="button" onClick={() => setTotal((n) => n + price)}>
                                    Add
                                </button>
                            </li>
                        ))}
                    </ul>
                    <div className="cart">
                        <div className="cart-head">
                            <strong>Cart</strong>
                            {data ? <span>{TEXT[s.lang].money(total)}</span> : <span data-pg-skeleton="text" />}
                        </div>
                        <div data-cart-goal="" aria-busy={!data} aria-label={data ? undefined : "Loading the cart"}>
                            {!data && s.gPlace === "cart" && (
                                <div className="pg-promo-goal" data-pg-promo-goal="inline" data-pg-promo-tiers={s.gSteps === "tiers" ? "" : undefined} aria-hidden>
                                    <p className="pg-promo-goal-text" data-pg-skeleton="text" />
                                    <div className="pg-promo-goal-track" />
                                </div>
                            )}
                            <div ref={cart} />
                        </div>
                        <button type="button" className="button secondary" onClick={() => setTotal(0)}>
                            Empty the cart
                        </button>
                    </div>
                </div>
                <p className="note">
                    Free shipping at 1,000; with tiers, 5% off at 2,000 and 10% at 3,000. Across the page, the bar has a × to take it away. In the top bar it is one of its messages, a thin line filling under it, and no clock beside it — the
                    &ldquo;this much more&rdquo; nudge: an empty cart reads where free shipping starts, and as the cart changes the bar turns to it.
                </p>
            </article>

            <article className="card">
                <div>
                    <h3>Kupon + ürünler · Coupon + products</h3>
                    <p>A code for everyone and a few products to come back for — what is in the cart, what goes with it, the best sellers. For a cart left behind, and for the back button from an ad.</p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="pLayout" s={s} set={set} options={[["modal", "Modal"], ["sheet", "Sheet"], ["page", "Whole page"]]} />
                    <Choice label="Gösterdiği · Shows" name="pKind" s={s} set={set} options={[["back", "Best sellers"], ["cart", "The cart"], ["added", "Goes with it"]]} />
                    <Choice label="Ürünlerde · On products" name="pAdd" s={s} set={set} options={[["add", "Add to cart"], ["none", "A link only"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => showPicks(s.pKind)}>
                        Show the coupon
                    </button>
                </div>
                <p className="note">
                    The products are the site's: a name, a price, a picture, a link. "Add to cart" calls the site — here it fills the cart of the goal bar above. Best sellers leave by "Leave anyway"; on a narrow screen a modal opens as a sheet, the products a row to swipe.
                </p>
            </article>

            <article className="card">
                <div>
                    <h3>Geri sayım · Countdown</h3>
                    <p>The time left to an offer: a campaign's end, the same for everyone — or a visitor's own minutes, kept so a reload does not start them again. In the page, or across its top or bottom.</p>
                </div>
                <div className="settings">
                    <Choice label="Yeri · Place" name="dPlace" s={s} set={set} options={[["inline", "In the page"], ["top", "Top of the page"], ["bottom", "Bottom of the page"]]} />
                    <Choice label="Bitişi · Ends" name="dEnds" s={s} set={set} options={[["date", "Tonight, for everyone"], ["minutes", "15 minutes each"]]} />
                    <Choice label="Yanında · Beside it" name="dWith" s={s} set={set} options={[["code", "A code"], ["action", "A button"], ["none", "Nothing"]]} />
                </div>
                <div data-countdown-spot="" aria-busy={!data} aria-label={data ? undefined : "Loading the countdown"}>
                    {!data && s.dPlace === "inline" && (
                        <div className="pg-promo-countdown" data-pg-promo-countdown="inline" aria-hidden>
                            <div className="pg-promo-countdown-words" aria-hidden>
                                <p className="pg-promo-countdown-title" data-pg-skeleton="text" />
                                <p className="pg-promo-countdown-text" data-pg-skeleton="text" />
                            </div>
                            <div className="pg-promo-countdown-clock">
                                {[0, 1, 2].map((i) => (
                                    <span key={i} data-pg-skeleton="" />
                                ))}
                            </div>
                            {s.dWith !== "none" && (
                                <div className="pg-promo-countdown-after">
                                    <span data-pg-skeleton={s.dWith} />
                                </div>
                            )}
                        </div>
                    )}
                    <div ref={spot} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => press(() => countdown())}>
                        Show the countdown
                    </button>
                    <button type="button" className="button secondary" onClick={() => clock.current?.remove()}>
                        Take it away
                    </button>
                    <button
                        type="button"
                        className="button secondary"
                        onClick={() => {
                            forgetPromo("in-practice-countdown");
                            if (s.dPlace === "inline" || clock.current?.element.isConnected) countdown();
                        }}
                    >
                        Start over
                    </button>
                </div>
                <p className="note">A visitor's minutes run from the first time it shows; Start over forgets them. At the end the clock gives way to "The sale is over" — or goes. A timer that starts again on every visit is one customers see through.</p>
            </article>

            <article className="card">
                <div>
                    <h3>Hediye kutusu · Gift boxes</h3>
                    <p>
                        A few boxes to pick from; the chosen one opens, then the others show what they held. Like the scratch card, the game comes first and a win asks for the e-mail. <code>open</code> asks the site what is inside.
                    </p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="bLayout" s={s} set={set} options={[["modal", "Modal"], ["sheet", "Sheet"]]} />
                    <Choice label="Kutular · Boxes" name="bBoxes" s={s} set={set} options={[["3", "Three"], ["4", "Four"]]} />
                    <Choice label="İstenen bilgi · Asks for" name="bAsks" s={s} set={set} options={[["email", "E-mail"], ["none", "Nothing"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => press(() => showGifts(first()))}>
                        Show the boxes
                    </button>
                    <button type="button" className="button secondary" onClick={startOver}>
                        Start over
                    </button>
                </div>
                <p className="note">One pick a visitor, kept like the others: opened again, the boxes are as they were left. The boxes take the accent colour; a narrow screen gets a sheet.</p>
            </article>

            <article className="card">
                <div>
                    <h3>Hafıza kartları · Memory cards</h3>
                    <p>
                        Cards face down, a pair of each campaign; turn two at a time, and the pair found is the visitor's. Like the boxes, the game comes first and a win asks for the e-mail. <code>open</code> asks the site for the prize — the cards take their faces as they turn, so the first pair is always it.
                    </p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="mLayout" s={s} set={set} options={[["modal", "Modal"], ["sheet", "Sheet"]]} />
                    <Choice label="Çiftler · Pairs" name="mPairs" s={s} set={set} options={[["3", "Three"], ["4", "Four"]]} />
                    <Choice label="İstenen bilgi · Asks for" name="mAsks" s={s} set={set} options={[["email", "E-mail"], ["none", "Nothing"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => press(() => showMemory(first()))}>
                        Show the cards
                    </button>
                    <button type="button" className="button secondary" onClick={startOver}>
                        Start over
                    </button>
                </div>
                <p className="note">The first turn never pairs; the other campaigns show once each, so no other pair can be made. One game a visitor: opened again, the pair found is face up. Cards not turned stay face down.</p>
            </article>

            <article className="card">
                <div>
                    <h3>Duyuru · Announcement</h3>
                    <p>A picture, a few words, a code or a button — no form, no game. A new collection, a sale, a word of trust. The picture may come fogged: the visitor wipes it clear with a finger.</p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="nLayout" s={s} set={set} options={[["modal", "Modal"], ["sheet", "Sheet"]]} />
                    <Choice label="Görsel · A picture" name="nPicture" s={s} set={set} options={[["drawing", "A drawing"], ["photo", "A photo"], ["none", "None"]]} />
                    <Choice label="Oran · Shape" name="nRatio" s={s} set={set} options={[["band", "A band, 16:10"], ["own", "Its own"]]} />
                    <Choice label="Buğu · Fog" name="nFog" s={s} set={set} options={[["clear", "Clear"], ["fog", "Fogged, to wipe"]]} />
                    <Choice label="Altında · Below it" name="nWith" s={s} set={set} options={[["code", "A code"], ["action", "A button"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => showNotice("summer")}>
                        Show the announcement
                    </button>
                </div>
                <p className="note">
                    "Its own" gives the box the picture's shape — a 4:5 photo stays 4:5 — up to most of the screen; a band crops it to 16:10. Half wiped, the fog goes by itself; it only hides the picture, so the words and the code are there for everyone from the start. A link button leaves the window open behind it, for the way back.
                </p>
            </article>

            <article className="card">
                <div>
                    <h3>Üst şerit · Top bar</h3>
                    <p>One line above the page: free shipping, a code, a few messages in turn — a clock beside them. In the page's flow, or stuck to the top as the page scrolls.</p>
                </div>
                <div className="settings">
                    <Choice label="Yeri · Place" name="rPlace" s={s} set={set} options={[["flow", "In the flow"], ["sticky", "Stays at the top"], ["fixed", "Fixed over the page"]]} />
                    <Choice label="Mesajlar · Messages" name="rMessages" s={s} set={set} options={[["one", "One"], ["three", "Three in turn"], ["goal", "With the cart goal"]]} />
                    <Choice label="Saat · Clock" name="rClock" s={s} set={set} options={[["tonight", "To tonight"], ["none", "None"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => topBar()}>
                        Show the bar
                    </button>
                    <button type="button" className="button secondary" onClick={() => bar.current?.remove()}>
                        Take it away
                    </button>
                </div>
                <p className="note">The messages turn every four seconds and wait while the pointer or the focus is on the bar; the arrows step through them. On a narrow screen the arrows give way to the words. With the cart goal, one of them is the way to free shipping, a thin line filling under it — here a sample cart of 550; the cart goal bar below shows it at work, in the top bar.</p>
            </article>

            <article className="card">
                <div>
                    <h3>Uygulama + QR · App + QR</h3>
                    <p>A code for the first order in the app. On a computer a QR to scan with the phone; on a phone the button of its store. The QR is drawn here, with no library.</p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="aLayout" s={s} set={set} options={[["modal", "Modal"], ["sheet", "Sheet"]]} />
                    <Choice label="Cihaz · Seen on" name="aDevice" s={s} set={set} options={[["auto", "This device"], ["computer", "A computer"], ["ios", "An iPhone"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={showApp}>
                        Show the app window
                    </button>
                </div>
                <p className="note">
                    The QR holds one link that sends each phone to its store; the store buttons under it are plain words, no official badges. The QR stays dark on light in a dark page too — phones read it best so.
                </p>
            </article>

            <section>
                <h2>Yardımcılar · Helpers</h2>
                <p>Not formats of their own: when a format shows, a word in the tab's title, and how often each may show.</p>
            </section>

            <article className="card">
                <div>
                    <h3>Tetikleyiciler · Triggers</h3>
                    <p>
                        The moments the scenarios wait for: about to leave, idle, half the page read, a while on the page, the back button — and who the visitor is. Each calls the site's function once; the site opens what suits it.
                    </p>
                </div>
                <div className="settings">
                    <Choice
                        label="Tetik · Trigger"
                        name="eWhen"
                        s={s}
                        set={set}
                        options={[
                            ["exit", "About to leave"],
                            ["idle", "Idle, 10 s"],
                            ["scroll", "Half the page"],
                            ["time", "10 s on the page"],
                            ["back", "The back button"],
                        ]}
                    />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={armTrigger}>
                        Set it
                    </button>
                    <button
                        type="button"
                        className="button secondary"
                        onClick={() => {
                            stopTrigger.current?.();
                            stopTrigger.current = null;
                            setTriggerSays("Not set.");
                        }}
                    >
                        Stop it
                    </button>
                </div>
                <p className="note">{triggerSays}</p>
                <p className="note">{visitor}</p>
            </article>

            <article className="card">
                <div>
                    <h3>Sekme başlığı · Tab title</h3>
                    <p>While the visitor is on another tab, this one's title says something — "Your cart is waiting", "10% off inside" — in turn with its own. Back on the page, the title is its own again.</p>
                </div>
                <div className="settings">
                    <Choice label="Mesaj · Message" name="wWords" s={s} set={set} options={[["one", "One"], ["two", "Two in turn"]]} />
                    <Choice label="Simge · Icon" name="wIcon" s={s} set={set} options={[["own", "Its own"], ["gift", "A gift"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={turnAway}>
                        Turn it on
                    </button>
                    <button
                        type="button"
                        className="button secondary"
                        onClick={() => {
                            away.current?.remove();
                            away.current = null;
                            setAwayOn(false);
                        }}
                    >
                        Turn it off
                    </button>
                </div>
                <p className="note">{awayOn ? "On — go to another tab and look at this one's title." : "Off."}</p>
            </article>

            <article className="card">
                <div>
                    <h3>Sıklık sınırı · Frequency</h3>
                    <p>
                        How often a format may show: so many times in a visit, so many days after a close, never again after an order. Each window counts its showings and closes under its <code>id</code>; <code>shouldShowPromo</code> asks the rules before it opens.
                    </p>
                </div>
                <div className="settings">
                    <Choice label="Ziyarette · Per visit" name="fVisit" s={s} set={set} options={[["1", "Once"], ["2", "Twice"], ["0", "No limit"]]} />
                    <Choice label="Kapatınca · After a close" name="fClose" s={s} set={set} options={[["1", "Wait a day"], ["7", "Wait a week"], ["0", "Show again"]]} />
                    <Choice label="Sipariş sonrası · After an order" name="fOrder" s={s} set={set} options={[["never", "Never again"], ["still", "Still shows"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={tryLimit}>
                        Try to show it
                    </button>
                    <button
                        type="button"
                        className="button secondary"
                        onClick={() => {
                            promoOrdered();
                            paintLimit("An order is placed.");
                        }}
                    >
                        Place an order
                    </button>
                    <button type="button" className="button secondary" onClick={startOver}>
                        Start over
                    </button>
                </div>
                <p className="note">{limit}</p>
            </article>

            <section>
                <h2>Senaryolar · Scenarios</h2>
                <p>When a campaign shows, and to whom — and the formats that suit it. Each scenario also needs a limit: how often in a visit, how many days after a close, never again after an order.</p>
            </section>

            <div className="table">
                <table>
                    <thead>
                        <tr>
                            <th>Senaryo</th>
                            <th>Scenario</th>
                            <th>Biçimler · Formats</th>
                        </tr>
                    </thead>
                    <tbody aria-busy={!data} aria-label={data ? undefined : "Loading the scenarios"}>
                        {!data &&
                            LINES.map(([tr, en, pills], i) => (
                                <tr key={i} aria-hidden>
                                    {[tr, en].map(([lines, wide], j) => (
                                        <td key={j}>
                                            <strong data-pg-skeleton="text" />
                                            <span data-pg-skeleton="text" style={{ "--lines": lines, "--wide": wide } as Vars} />
                                        </td>
                                    ))}
                                    <td>
                                        <div className="formats">
                                            {pills.map((width, j) => (
                                                <span key={j} data-pg-skeleton="" style={{ width: `${width}rem` }} />
                                            ))}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        {data?.scenarios.map((sc) => (
                            <tr key={sc.id}>
                                {[sc.tr, sc.en].map(([name, when]) => (
                                    <td key={name}>
                                        <strong>{name}</strong>
                                        <span>{when}</span>
                                    </td>
                                ))}
                                <td>
                                    <div className="formats">
                                        {sc.formats.map((f) => {
                                            const name = `${FORMATS[f].tr} · ${FORMATS[f].en}`;
                                            return FORMATS[f].ready ? (
                                                <button key={f} type="button" onClick={() => show[f](sc)}>
                                                    {name} ▸
                                                </button>
                                            ) : (
                                                <span key={f} className="soon" title="Yakında · Soon">
                                                    {name}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

/* ---------------------------------------------------------------------
 * The example page: made-up data, to try it out.
 * ------------------------------------------------------------------- */

export default function InPractice() {
    const query = useQuery();
    const withLenis = query.get("lenis") !== "0";
    const withBar = query.get("bar") !== "0";
    const data = useServer<CampaignData>(DATA);

    return (
        <>
            {/* Demo only: how long the made-up server takes. */}
            <DemoWait />
            <LoadingLine />
            <PlusGuard />
            {withLenis && <SmoothScroll />}
            {withBar && <Bar />}

            {/* The skeleton: the page in .pg-bodyUp, the footer in .pg-bodyDown. What
                is fixed over the page stands outside it. */}
            <div className="pg-body">
                <div className="pg-bodyUp">
                    <main className="page">
                        <SchemeSwitch />

                        <header>
                            <h1>promo</h1>
                            <p>
                                Campaign formats for a store, and a table of when to show each. Pick a scenario, press a
                                format, and it opens on this page — the way a visitor would see it.
                            </p>
                            <p>
                                The campaigns are fetched after the page: grey until they are here. A window opens at once,
                                whatever it still waits for.
                            </p>
                        </header>

                        <div className="switches">
                            <div>
                                <span>Smooth scroll</span>
                                <Switch query={query} name="lenis" value="">
                                    with Lenis
                                </Switch>
                                <Switch query={query} name="lenis" value="0">
                                    without Lenis
                                </Switch>
                            </div>
                            <div>
                                <span>Scrollbar</span>
                                <Switch query={query} name="bar" value="">
                                    our scrollbar
                                </Switch>
                                <Switch query={query} name="bar" value="0">
                                    the browser&apos;s
                                </Switch>
                            </div>
                        </div>

                        <Campaigns data={data} />
                    </main>
                </div>
                <div className="pg-bodyDown">
                    <footer className="foot">@plusguard/promo</footer>
                </div>
            </div>
        </>
    );
}

function useQuery(): URLSearchParams {
    const [query, setQuery] = useState(() => new URLSearchParams());
    useEffect(() => setQuery(new URLSearchParams(location.search)), []);
    return query;
}

function Switch({ query, name, value, children }: { query: URLSearchParams; name: string; value: string; children: ReactNode }) {
    const next = new URLSearchParams(query);
    if (value) next.set(name, value);
    else next.delete(name);
    return (
        <a href={`?${next}`} aria-current={(query.get(name) ?? "") === value ? "true" : undefined}>
            {children}
        </a>
    );
}

/* ---------- The example's own: the colour scheme, one for every example ---- */

function SchemeSwitch() {
    const [choice, setChoice] = useScheme();
    // Before the paint, not after it: no flash of the other one.
    useLayoutEffect(() => {
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        system.addEventListener("change", apply);
        return () => system.removeEventListener("change", apply);
    }, [choice]);
    return (
        <div className="scheme" role="group" aria-label="Colour scheme">
            {["system", "light", "dark"].map((c) => (
                <button key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}>
                    {c[0].toUpperCase() + c.slice(1)}
                </button>
            ))}
        </div>
    );
}

function useScheme() {
    const value = useSyncExternalStore(
        listen,
        () => localStorage.getItem("pg-example-scheme") || "system",
        () => "system",
    );
    const set = (next: string) => {
        localStorage.setItem("pg-example-scheme", next);
        dispatchEvent(new Event("pg-example:kept"));
    };
    return [value, set] as const;
}
function listen(changed: () => void) {
    addEventListener("storage", changed);
    addEventListener("pg-example:kept", changed);
    return () => {
        removeEventListener("storage", changed);
        removeEventListener("pg-example:kept", changed);
    };
}
