"use client";

import { useEffect, useRef, useState } from "react";
import { forgetPromo, openScratch, openSignup, openWheel, showCartGoal, showCorner, showTab, type GoalHandle, type PromoHandle, type PromoResult, type TabHandle } from "@plusguard/promo";
import "@plusguard/promo/index.css";

/*
 * The static example's page, in React: the wheel's settings, and the table
 * of scenarios with a button for each format that is ready. The same words,
 * the same prizes; the page's own styles are the static example's.
 *
 * openWheel builds its own <dialog> on <body> — nothing to render. Keep the
 * handle to close it when the component goes (a route change).
 */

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
    gPlace: "cart" | "top" | "bottom";
    gSteps: "one" | "tiers";
};

// --- What the windows say, in both languages. ---
const FORMATS: Record<string, { tr: string; en: string; ready?: boolean }> = {
    wheel: { tr: "Çark", en: "Wheel", ready: true },
    scratch: { tr: "Kazı kartı", en: "Scratch cards", ready: true },
    gift: { tr: "Hediye kutusu", en: "Gift boxes" },
    signup: { tr: "Form karşılığı kod", en: "Sign-up code", ready: true },
    products: { tr: "Kupon + ürünler", en: "Coupon + products" },
    corner: { tr: "Köşe kartı", en: "Corner card", ready: true },
    tab: { tr: "Kenar sekmesi", en: "Side tab", ready: true },
    countdown: { tr: "Geri sayım", en: "Countdown" },
    bar: { tr: "Üst şerit", en: "Top bar" },
    shipping: { tr: "Kargo çubuğu", en: "Cart goal bar", ready: true },
    notice: { tr: "Duyuru", en: "Announcement" },
    app: { tr: "Uygulama + QR", en: "App + QR" },
};

type Scenario = {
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
    /** The corner card: badge, title, text — Turkish, English; what it shows. */
    corner?: [[string, string, string], [string, string, string]];
    cornerKind?: "code" | "dress" | "belt" | "trust";
    cornerCode?: string;
    /** The cart goal bar with its tiers. */
    goalTiers?: boolean;
    layout?: Settings["layout"];
};

const SCENARIOS: Scenario[] = [
    {
        id: "first",
        tr: ["İlk geliş", "Siteye ilk kez gelen; birkaç saniye sonra ya da sayfanın bir kısmı kaydırılınca."],
        en: ["First visit", "Someone new to the store; after a few seconds, or once part of the page is scrolled."],
        formats: ["wheel", "signup", "scratch", "tab"],
        wheel: ["Çark Çevir, İndirimi Kazan!", "Spin the wheel, win a discount!"],
        scratch: [["Kazı, kazan!", "Kartı kazı, altındaki indirim senin."], ["Scratch and win!", "Scratch the card — the discount under it is yours."]],
        signup: [["%10 indirim", "İlk siparişine özel", "E-postanı bırak, kodun hemen gelsin."], ["10% off", "On your first order", "Leave your e-mail and get your code now."]],
    },
    {
        id: "returning",
        corner: [["Tekrar hoş geldin", "Seçtiklerin seni bekliyor", "Kaldığın yerden devam et — bu kod bugün kargoyu bedava yapar."], ["Welcome back", "Your picks are waiting", "Pick up where you left off — this code makes shipping free today."]],
        cornerKind: "code",
        cornerCode: "TEKRAR",
        tr: ["Geri dönen ziyaretçi", "Daha önce gelmiş, henüz kod almamış."],
        en: ["Returning visitor", "Has been here before, and has no code yet."],
        formats: ["wheel", "corner"],
        wheel: ["Tekrar hoş geldin! Şansını dene", "Welcome back! Try your luck"],
    },
    {
        id: "exit",
        tr: ["Çıkış niyeti", "Masaüstünde fare tarayıcının üstüne gider; telefonda hızla yukarı kaydırır ya da sekmeden çıkar."],
        en: ["About to leave", "On a computer the pointer heads for the top of the browser; on a phone, a quick scroll up or leaving the tab."],
        formats: ["wheel", "signup", "scratch"],
        wheel: ["Gitmeden bir çevir", "One spin before you go"],
        scratch: [["Gitmeden bir kazı", "Kartın altında bir hediye var."], ["One scratch before you go", "There is a gift under the card."]],
        signup: [["%15 indirim", "Gitmeden önce", "Bu kod yalnız bugün geçerli."], ["15% off", "Before you go", "This code works today only."]],
    },
    {
        id: "added",
        corner: [["Bununla iyi gider", "Deri Kemer", "Elbisenle birlikte %15 indirimli."], ["Goes well with it", "Leather belt", "15% off with your dress."]],
        cornerKind: "belt",
        tr: ["Sepete ekleme", "Ürün sepete eklendiği an; sepet çekmecesi açılırken ya da hemen ardından."],
        en: ["Added to cart", "The moment an item goes in the cart; as the cart drawer opens, or just after."],
        formats: ["shipping", "products", "corner"],
    },
    {
        id: "cart",
        tr: ["Sepetten vazgeçme", "Sepette ürün varken çıkmak üzere, sepet sayfasından ayrılıyor ya da ürün siliyor."],
        en: ["Leaving a full cart", "Items in the cart and about to leave, leaving the cart page, or removing an item."],
        formats: ["products", "tab", "countdown"],
        signup: [["%5 indirim", "Sepetin seni bekliyor", "Siparişini şimdi tamamla, %5 bizden."], ["5% off", "Your cart is waiting", "Finish your order now and take 5% off."]],
    },
    {
        id: "checkout",
        corner: [["Güvenle alışveriş", "Kargo bedava · 14 gün iade", "Ödemen 256-bit SSL ile korunuyor; bir sorun olursa iade bizden."], ["Shop with peace of mind", "Free shipping · 14-day returns", "Your payment is protected with 256-bit SSL; if anything is wrong, returns are on us."]],
        cornerKind: "trust",
        tr: ["Ödeme sayfasından çıkış", "Ödeme adımında ayrılmak üzere — burada indirimden çok güven işe yarar: kargo, iade, güvenli ödeme."],
        en: ["Leaving the checkout", "About to leave the payment step — trust works better than a discount here: shipping, returns, safe payment."],
        formats: ["notice", "corner"],
    },
    {
        id: "coupon",
        corner: [["Kod mu arıyorsun?", "Bunu dene", "İlk siparişinde %10 indirim."], ["Looking for a code?", "Try this one", "10% off your first order."]],
        cornerKind: "code",
        cornerCode: "HOSGELDIN10",
        tr: ["Kupon kodu arayan", "Ödemede kupon alanına yanlış kod yazıyor ya da alanı açıp boş bırakıyor."],
        en: ["Looking for a coupon", "Types a wrong code in the coupon field at checkout, or opens it and leaves it empty."],
        formats: ["signup", "corner"],
        signup: [["%10 indirim", "Geçerli bir kodun yok mu?", "E-postanı bırak, sana özel kod hemen gelsin."], ["10% off", "No code that works?", "Leave your e-mail and get one of your own now."]],
    },
    {
        id: "back",
        tr: ["Reklamdan gelip geri basma", "Reklamdan gelen geri tuşuna basıyor — sayfaya en az bir kez dokunmuş olmalı."],
        en: ["Back button from an ad", "A visitor from an ad presses back — after touching the page at least once."],
        formats: ["products"],
    },
    {
        id: "product",
        corner: [["Flaş indirim", "Keten Gömlek Elbise", "Sonraki 2 saat %20 indirimli."], ["Flash sale", "Linen shirt dress", "20% off for the next two hours."]],
        cornerKind: "dress",
        tr: ["Ürün inceleme", "Aynı ürüne bir süre bakıyor ya da ona tekrar dönüyor."],
        en: ["Looking at a product", "Stays on a product for a while, or comes back to it."],
        formats: ["signup", "corner"],
        signup: [["%10 indirim", "İncelediğin üründe", "Kodu sepette kullan."], ["10% off", "On the product you are looking at", "Use the code in your cart."]],
    },
    {
        id: "favourite",
        tr: ["Favorilere ekleyen", "Bir ürünü favorilerine ekledi."],
        en: ["Adds to favourites", "Saves an item to their favourites."],
        formats: ["signup"],
        signup: [["Haber verelim", "Favorin indirime girince", "E-postanı bırak, fiyatı düşünce ilk sen bil — bir de kod bizden."], ["We'll tell you", "When your favourite goes on sale", "Leave your e-mail, be the first to know when the price drops — and take a code."]],
    },
    {
        id: "threshold",
        tr: ["Sepet tutarı eşiği", "Ücretsiz kargoya ya da bir sonraki indirime kalan tutar."],
        en: ["Close to a cart threshold", "What is left to free shipping or to the next discount."],
        formats: ["shipping", "notice"],
        goalTiers: true,
    },
    {
        id: "idle",
        corner: [["Hâlâ burada mısın?", "Sana %5 ayırdık", "Kodu sepette kullan."], ["Still here?", "We kept 5% for you", "Use the code in your cart."]],
        cornerKind: "code",
        cornerCode: "BURADA5",
        tr: ["Hareketsizlik", "Bir süredir hiçbir şeye dokunmadı."],
        en: ["Idle", "Has not touched anything for a while."],
        formats: ["wheel", "corner"],
        wheel: ["Hâlâ karar veremedin mi?", "Still deciding?"],
    },
    {
        id: "browsing",
        tr: ["Birkaç sayfa gezen", "3–4 ürüne baktı ama sepete bir şey koymadı — ilk gelişten daha ilgili."],
        en: ["Browsing a while", "Looked at three or four items but put nothing in the cart — keener than a first visit."],
        formats: ["wheel", "tab"],
        wheel: ["Beğendiğin bir şey var mı? Bir çevir", "Seen something you like? Take a spin"],
    },
    {
        id: "utm",
        tr: ["Kampanya linkinden gelen", "Reklam, e-posta ya da sosyal medya bağlantısından (UTM) geliyor."],
        en: ["From a campaign link", "Arrives from an ad, an e-mail or a social post (UTM)."],
        formats: ["wheel", "notice"],
        wheel: ["Reklamdan gelene özel çark", "A wheel for our ad's visitors"],
    },
    {
        id: "dates",
        tr: ["Tarih aralığı", "Black Friday, yıl sonu — bitince kendiliğinden kapanır."],
        en: ["A date range", "Black Friday, the end of the year — closes by itself when it is over."],
        formats: ["bar", "countdown", "scratch", "gift"],
        scratch: [["Black Friday kartı", "Üç aynısı gelirse indirim senin."], ["The Black Friday card", "Three of a kind and the discount is yours."]],
        tiles: 3,
    },
    {
        id: "device",
        tr: ["Cihaz", "Telefonda alttan açılan sayfa; masaüstünde uygulama için QR."],
        en: ["Device", "A sheet from the bottom on a phone; a QR for the app on a computer."],
        formats: ["wheel", "app"],
        wheel: ["Çark Çevir, İndirimi Kazan!", "Spin the wheel, win a discount!"],
        layout: "sheet",
    },
    {
        id: "guest",
        tr: ["Üye olmayan", "Giriş yapmamış ziyaretçi."],
        en: ["Not signed in", "A visitor without an account."],
        formats: ["signup", "wheel"],
        wheel: ["Üye ol, çarkı çevir", "Sign up and spin the wheel"],
        signup: [["150 TL", "Üye olana hoş geldin hediyesi", "Hesabını aç, kodun hemen gelsin."], ["₺150", "A welcome gift for signing up", "Open your account and get your code now."]],
    },
    {
        id: "after",
        tr: ["Sipariş sonrası", "Teşekkür sayfası: bir sonraki siparişe kod ya da arkadaşını getir, ikiniz de kazanın."],
        en: ["After an order", "The thank-you page: a code for the next order, or bring a friend and you both win."],
        formats: ["signup", "scratch"],
        signup: [["%15 indirim", "Bir sonraki siparişine", "Arkadaşını getir, ikiniz de %15 kazanın."], ["15% off", "On your next order", "Bring a friend and you both get 15% off."]],
        scratch: [["Teşekkürler! Bir kart da bizden", "Kazı, bir sonraki siparişindeki indirimini gör."], ["Thank you! A card from us", "Scratch it to see your discount on your next order."]],
    },
];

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
        labels: { close: "Kapat", spin: "Çevir", spinning: "Çark dönüyor…", claim: "Kodumu göster", claiming: "Bir saniye…", start: "Kartımı al", starting: "Bir saniye…", scratch: "Kazımak için sürükle", revealAll: "Hepsini aç", goalLeft: "{goal} için {amount} daha", goalDone: "{goal} senin!", email: "E-posta", copy: "Kopyala", copied: "Kopyalandı", continue: "Alışverişe devam et", error: "Bir sorun oldu, tekrar dener misin?" },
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

// Pictures for the corner card's products, drawn here.
const PICTURES = {
    dress: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#efe9e1"/><path d="M48 22h24l4 14-6 6 14 56H36l14-56-6-6z" fill="#7a7a72"/></svg>',
    belt: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#efe9e1"/><rect x="14" y="52" width="92" height="16" rx="3" fill="#6b5a4a"/><rect x="30" y="47" width="22" height="26" rx="3" fill="none" stroke="#c9a86a" stroke-width="5"/></svg>',
};

// The cart's products: a name, a price.
const PRODUCTS: [string, number][] = [
    ["Leather belt", 250],
    ["Straw bag", 400],
    ["Linen shirt dress", 750],
];

const TAB = { wheel: ["Çarkı çevir", "Spin the wheel"], scratch: ["Kartını kazı", "Scratch your card"] };

// --- The site's server, played here: a prize by weight, a code. ---
function pick() {
    let n = Math.random() * PRIZES.reduce((t, p) => t + p.weight, 0);
    return PRIZES.find((p) => (n -= p.weight) < 0) ?? PRIZES[0];
}
const code = () => Array.from({ length: 9 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

// --- Settings: kept in this browser. ---
const KEY = "pg-example-promo";
const DEFAULTS: Settings = { lang: "tr", layout: "side", asks: "phone", logo: "logo", sLayout: "modal", sAsks: "email", sImage: "image", xLayout: "modal", xTiles: "one", xAsks: "email", tSide: "right", tOpens: "signup", tAfter: "tab", cCorner: "bottom-left", cKind: "returning", cAfter: "tab", gPlace: "cart", gSteps: "tiers" };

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

export default function PromoExample() {
    const [s, setS] = useState<Settings>(DEFAULTS);
    const open = useRef<PromoHandle | null>(null);
    const tab = useRef<TabHandle | null>(null);
    const corner = useRef<TabHandle | null>(null);
    const goal = useRef<GoalHandle | null>(null);
    const cart = useRef<HTMLDivElement>(null);
    // The cart here is a number; on a site, the cart's own.
    const [total, setTotal] = useState(0);

    useEffect(() => {
        try {
            setS({ ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") });
        } catch {}
        // A route change takes the open wheel with it.
        return () => {
            open.current?.close();
            tab.current?.remove();
            corner.current?.remove();
            goal.current?.remove();
        };
    }, []);

    // A setting changed: the bar again, as set.
    useEffect(() => {
        if (s.gPlace === "cart" || goal.current?.element.isConnected) cartGoal();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [s.gPlace, s.gSteps, s.lang]);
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
            id: "example-" + scenario.id,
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
                await new Promise((r) => setTimeout(r, 400));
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
            id: "example-signup-" + scenario.id,
            layout: s.sLayout,
            offer,
            title,
            text,
            image: s.sImage === "image" ? GIFT : undefined,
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
                await new Promise((r) => setTimeout(r, 400));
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
        const asks = s.xAsks === "email";
        open.current = openScratch({
            id: "example-scratch-" + scenario.id,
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
            // In a store: fetch("/api/scratch", { method: "POST", body: JSON.stringify(values) }).then((r) => r.json())
            scratch: async () => {
                await new Promise((r) => setTimeout(r, 400));
                const p = pick();
                // Three to match: a win, three alike; no win, three apart.
                const reveal =
                    tiles > 1 && p.lose
                        ? PRIZES.filter((x) => !x.lose)
                              .sort(() => Math.random() - 0.5)
                              .slice(0, tiles)
                              .map(label)
                        : label(p);
                return { title: p[s.lang][1], text: p[s.lang][2], code: p.lose ? undefined : code(), reveal };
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
        tab: (sc) => leaveTab(sc.signup ? "signup" : "wheel", sc),
        corner: cornerCard,
        // From the table: something in the cart, the bar across the top.
        shipping: (sc) => {
            const now = total || 750;
            setTotal(now);
            cartGoal(s.gPlace === "cart" ? "top" : s.gPlace, sc.goalTiers, now);
        },
    };

    // The cart goal bar: free shipping, or tiers on the way.
    function cartGoal(place = s.gPlace, tiers = s.gSteps === "tiers", now = total) {
        const t = TEXT[s.lang];
        const steps = [{ at: 1000, label: t.goals[0] }];
        if (tiers) steps.push({ at: 2000, label: t.goals[1] }, { at: 3000, label: t.goals[2] });
        goal.current = showCartGoal({
            id: "example-goal",
            total: now,
            steps,
            target: place === "cart" ? (cart.current ?? undefined) : undefined,
            place: place === "cart" ? undefined : place,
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
            id: "example-corner",
            corner: s.cCorner,
            badge,
            title,
            text,
            code: scenario.cornerCode,
            image: product ? "data:image/svg+xml," + encodeURIComponent(PICTURES[kind]) : undefined,
            action: product ? { label: t.cornerAction[kind === "belt" ? 0 : 1], href: "#" } : undefined,
            tab: s.cAfter === "tab" ? badge : undefined,
            labels: t.labels,
        });
    }

    // The side tab: the offer, or a word for the window it opens.
    function leaveTab(kind: "wheel" | "signup" | "scratch", scenario: Scenario) {
        const i = s.lang === "tr" ? 0 : 1;
        tab.current = showTab({
            id: "example-tab",
            label: kind === "signup" ? scenario.signup![i][0] : TAB[kind][i],
            side: s.tSide,
            labels: TEXT[s.lang].labels,
            onOpen: () => show[kind](scenario),
        });
    }
    // Closed without a code: the offer waits on the edge.
    function left(result: PromoResult | null, kind: "wheel" | "signup" | "scratch", scenario: Scenario) {
        if (!result && s.tAfter === "tab") leaveTab(kind, scenario);
    }

    return (
        <main className="page">
            <header>
                <h1>promo</h1>
                <p>Campaign formats for a store, and a table of when to show each. Pick a scenario, press a format, and it opens on this page — the way a visitor would see it.</p>
            </header>

            <Choice label="Pencerelerin dili · The windows speak" name="lang" s={s} set={set} options={[["tr", "Türkçe"], ["en", "English"]]} />

            <section>
                <h2>Biçimler · Formats</h2>
                <p>Six are here; the rest come one by one.</p>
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
                    <button type="button" className="button" onClick={() => showWheel(SCENARIOS[0])}>
                        Show the wheel
                    </button>
                    <button type="button" className="button secondary" onClick={() => forgetPromo()}>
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
                    <button type="button" className="button" onClick={() => showSignup(SCENARIOS[0])}>
                        Show the form
                    </button>
                    <button type="button" className="button secondary" onClick={() => forgetPromo()}>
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
                        A card to scratch with a finger or the mouse — one, or three to match. What is under the foil comes from the site before the card shows: <code>scratch</code> asks its server.
                    </p>
                </div>
                <div className="settings">
                    <Choice label="Yerleşim · Layout" name="xLayout" s={s} set={set} options={[["modal", "Modal"], ["sheet", "Sheet"]]} />
                    <Choice label="Kart · The card" name="xTiles" s={s} set={set} options={[["one", "One"], ["three", "Three to match"]]} />
                    <Choice label="İstenen bilgi · Asks for" name="xAsks" s={s} set={set} options={[["email", "E-mail"], ["none", "Nothing"]]} />
                </div>
                <div className="actions">
                    <button type="button" className="button" onClick={() => showScratch(SCENARIOS[0])}>
                        Show the scratch card
                    </button>
                    <button type="button" className="button secondary" onClick={() => forgetPromo()}>
                        Start over
                    </button>
                </div>
                <p className="note">
                    Half the foil off, the rest goes by itself; "Reveal it all" opens it with a key or a tap. Three alike win. One card a visitor, kept like the others.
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
                    <button type="button" className="button" onClick={() => leaveTab(s.tOpens, SCENARIOS[0])}>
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
                    <button type="button" className="button" onClick={() => cornerCard(SCENARIOS.find((sc) => sc.id === s.cKind)!)}>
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
                    <Choice label="Yeri · Place" name="gPlace" s={s} set={set} options={[["cart", "In the cart"], ["top", "Top of the page"], ["bottom", "Bottom of the page"]]} />
                    <Choice label="Hedefler · Goals" name="gSteps" s={s} set={set} options={[["one", "Free shipping"], ["tiers", "Tiers"]]} />
                </div>
                <div className="shop">
                    <ul className="products">
                        {PRODUCTS.map(([name, price]) => (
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
                            <span>{TEXT[s.lang].money(total)}</span>
                        </div>
                        <div ref={cart} />
                        <button type="button" className="button secondary" onClick={() => setTotal(0)}>
                            Empty the cart
                        </button>
                    </div>
                </div>
                <p className="note">Free shipping at 1,000; with tiers, 5% off at 2,000 and 10% at 3,000. Across the page, the bar has a × to take it away.</p>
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
                    <tbody>
                        {SCENARIOS.map((sc) => (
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
        </main>
    );
}
