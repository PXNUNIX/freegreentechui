/* === HUD themes (custom): GTA SA / СССР / Windows 95 / Минимализм / Лесопромхоз ===
   Replaces the stock v8() HUD component in App.js. Stock GreenTech HUD (hud.skin 0..2)
   is rendered untouched when the custom HUD theme is "Стандартный" (pref = 0).
   pref: 0 Стандартный, 1 GTA SA, 2 СССР, 3 Windows 95, 4 Минимализм, 5 Лесопромхоз
   ================================================================================ */
const UAZ_HUD_LS = "gt.uaz.hud", UAZ_HUD_VER = "gt.uaz.hud.v", UAZ_UI_LS = "gt.uaz.ui";
/* pref: 0 Стандартный, 1 GTA SA, 2 GTA IV, 3 GTA V, 4 СССР, 5 Windows 95, 6 Минимализм, 7 Лесопромхоз */
const UAZ_THEME_KEYS = ["", "sa", "gta4", "gta5", "ussr", "w95", "min", "les"];
const uazHudStore = { pref: 0 };
const uazUiStore = { pref: 0 }; /* 0 = весь интерфейс в стиле HUD, 1 = стандартный интерфейс */
try {
  let hp0 = Number(window.localStorage.getItem(UAZ_HUD_LS));
  if (Number(window.localStorage.getItem(UAZ_HUD_VER) || 0) < 2) {
    /* migration from v1 order: 0 std, 1 sa, 2 ussr, 3 w95, 4 min, 5 les */
    const oldMap = [0, 1, 4, 5, 6, 7];
    hp0 = Number.isInteger(hp0) && hp0 >= 0 && hp0 <= 5 ? oldMap[hp0] : 0;
    window.localStorage.setItem(UAZ_HUD_LS, String(hp0));
    window.localStorage.setItem(UAZ_HUD_VER, "2");
  }
  if (Number.isInteger(hp0) && hp0 >= 0 && hp0 <= 7) uazHudStore.pref = hp0;
  if (Number(window.localStorage.getItem(UAZ_UI_LS)) === 1) uazUiStore.pref = 1;
} catch (e) {}
const uazHudSubs = new Set();
function uazHudNotify() { uazHudSubs.forEach((fn) => { try { fn(); } catch (e) {} }); }
function uazHudSetPref(v) {
  const n = Math.max(0, Math.min(7, Math.round(Number(v) || 0)));
  if (uazHudStore.pref === n) return;
  uazHudStore.pref = n;
  try { window.localStorage.setItem(UAZ_HUD_LS, String(n)); window.localStorage.setItem(UAZ_HUD_VER, "2"); } catch (e) {}
  uazHudNotify();
}
function uazHudUse() {
  const [, f] = r.useState(0);
  r.useEffect(() => {
    const fn = () => f((x) => x + 1);
    uazHudSubs.add(fn);
    return () => { uazHudSubs.delete(fn); };
  }, []);
  return uazHudStore;
}
const uazUiSubs = new Set();
function uazUiNotify() { uazUiSubs.forEach((fn) => { try { fn(); } catch (e) {} }); }
function uazUiSetPref(v) {
  const n = Math.max(0, Math.min(1, Math.round(Number(v) || 0)));
  if (uazUiStore.pref === n) return;
  uazUiStore.pref = n;
  try { window.localStorage.setItem(UAZ_UI_LS, String(n)); } catch (e) {}
  uazUiNotify();
}
function uazUiUse() {
  const [, f] = r.useState(0);
  r.useEffect(() => {
    const fn = () => f((x) => x + 1);
    uazUiSubs.add(fn);
    return () => { uazUiSubs.delete(fn); };
  }, []);
  return uazUiStore;
}
const uazHudPad2 = (n) => String(n).padStart(2, "0");
const uazHudNow = () => { const d = new Date(); return uazHudPad2(d.getHours()) + ":" + uazHudPad2(d.getMinutes()); };
function uazHudClock() {
  const [t, setT] = r.useState(uazHudNow);
  r.useEffect(() => { const id = window.setInterval(() => setT(uazHudNow()), 5000); return () => window.clearInterval(id); }, []);
  return t;
}
const uazHudPct = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
const uazHudNum = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const uazHudSrv = (srv) => { const v = String(srv ?? ""); return v === "" || v === "null" || v === "undefined" ? "—" : v === "test" ? "ТЕСТ" : v; };
const uazHudPrep = (s) => {
  const clip = Math.max(0, Math.round(Number(s.clip) || 0));
  const total = Math.max(0, Math.round(Number(s.total) || 0));
  const bank = uazHudNum(s.bank), food = uazHudNum(s.food), water = uazHudNum(s.water);
  return {
    cash: Math.max(0, Math.round(Number(s.cash) || 0)),
    bank: bank === null ? null : Math.max(0, Math.round(bank)),
    hp: uazHudPct(s.health), ar: uazHudPct(s.armour),
    food: food === null ? null : uazHudPct(food), water: water === null ? null : uazHudPct(water),
    fist: x8(s.weapon), wname: p8(s.weapon), wicon: u8(s.weapon), clip, reserve: Math.max(0, total - clip)
  };
};

/* ---------------- 1. GTA San Andreas ---------------- */
function uazHudSA({ s, clock }) {
  const q = uazHudPrep(s);
  return e.jsxs("div", { className: "uazHud uazHud--sa", children: [
    !q.fist && e.jsxs("div", { className: "saWeapon", children: [
      e.jsx("img", { className: "saWeaponIcon", src: q.wicon, alt: "", draggable: "false" }),
      e.jsxs("b", { className: "saAmmo", children: [q.clip, "-", q.reserve] })
    ] }),
    e.jsx("div", { className: "saClock", children: clock }),
    e.jsxs("div", { className: "saMoney", children: ["$", String(q.cash).padStart(8, "0")] }),
    q.bank !== null && e.jsxs("div", { className: "saBank", children: ["$", String(q.bank).padStart(8, "0")] }),
    e.jsxs("div", { className: "saBars", children: [
      e.jsx("div", { className: "saBar saBar--hp", children: e.jsx("i", { style: { width: q.hp + "%" } }) }),
      e.jsx("div", { className: "saBar saBar--ar", children: e.jsx("i", { style: { width: q.ar + "%" } }) }),
      q.food !== null && e.jsx("div", { className: "saBar saBar--food", children: e.jsx("i", { style: { width: q.food + "%" } }) }),
      q.water !== null && e.jsx("div", { className: "saBar saBar--water", children: e.jsx("i", { style: { width: q.water + "%" } }) })
    ] })
  ] });
}

/* ---------------- 2. СССР ---------------- */
function uazHudUSSR({ s, srv }) {
  const q = uazHudPrep(s);
  const row = (key, label, val, cls) => e.jsxs("div", { className: "ussrRow ussrRow--" + cls, children: [
    e.jsx("span", { className: "ussrLabel", children: label }),
    e.jsx("div", { className: "ussrBar", children: e.jsx("i", { style: { width: val + "%" } }) }),
    e.jsx("b", { className: "ussrVal", children: val + "%" })
  ] }, key);
  return e.jsxs("div", { className: "uazHud uazHud--ussr", children: [
    e.jsxs("div", { className: "ussrCard", children: [
      e.jsxs("div", { className: "ussrHead", children: [
        e.jsx("span", { className: "ussrStar", children: e.jsx("svg", { viewBox: "0 0 24 24", children: e.jsx("path", { d: "M12 1.7l3.05 6.5 7.15.92-5.28 4.98 1.36 7.1L12 17.72 5.72 21.2l1.36-7.1L1.8 9.12l7.15-.92z" }) }) }),
        e.jsx("b", { children: "СССР" }),
        e.jsxs("i", { children: ["СЕРВЕР №", uazHudSrv(srv)] })
      ] }),
      row("hp", "ЗДОРОВЬЕ", q.hp, "hp"),
      row("ar", "БРОНЯ", q.ar, "ar"),
      q.food !== null && row("food", "ПАЁК", q.food, "food"),
      q.water !== null && row("water", "ВОДА", q.water, "water"),
      e.jsxs("div", { className: "ussrMoney", children: [e.jsx("span", { children: "НАЛИЧНЫЕ" }), e.jsxs("b", { children: [De(q.cash), " ₽"] })] }),
      q.bank !== null && e.jsxs("div", { className: "ussrMoney", children: [e.jsx("span", { children: "ВКЛАД" }), e.jsxs("b", { children: [De(q.bank), " ₽"] })] }),
      e.jsxs("div", { className: "ussrWeapon", children: [
        e.jsx("span", { children: "ВООРУЖЕНИЕ" }),
        e.jsx("b", { children: q.fist ? "КУЛАКИ" : q.wname }),
        !q.fist && e.jsxs("em", { children: [q.clip, " / ", q.reserve] })
      ] })
    ] })
  ] });
}

/* ---------------- 3. Windows 95 ---------------- */
function uazHudWin({ s, srv, clock }) {
  const q = uazHudPrep(s);
  const px = (x, y, w, h, c) => e.jsx("rect", { x, y, width: w, height: h, fill: c }, x + "_" + y);
  const heart = e.jsxs("svg", { className: "w95Icon", viewBox: "0 0 9 8", shapeRendering: "crispEdges", children: [
    px(1, 0, 2, 1, "#e02b2b"), px(6, 0, 2, 1, "#e02b2b"),
    px(0, 1, 4, 1, "#e02b2b"), px(5, 1, 4, 1, "#e02b2b"),
    px(0, 2, 9, 2, "#e02b2b"),
    px(1, 4, 7, 1, "#e02b2b"),
    px(2, 5, 5, 1, "#e02b2b"),
    px(3, 6, 3, 1, "#e02b2b"),
    px(4, 7, 1, 1, "#e02b2b"),
    px(2, 1, 1, 1, "#ffb3b3")
  ] });
  const row = (key, label, val) => e.jsxs("div", { className: "w95Row", children: [
    e.jsx("span", { className: "w95Label", children: label }),
    e.jsx("div", { className: "w95Field", children: e.jsx("i", { style: { width: val + "%" } }) }),
    e.jsx("b", { className: "w95Num", children: val + "%" })
  ] }, key);
  return e.jsxs("div", { className: "uazHud uazHud--w95", children: [
    e.jsxs("div", { className: "w95Win", children: [
      e.jsxs("div", { className: "w95Title", children: [
        heart,
        e.jsx("b", { children: "Показатели — LPH EDITION" }),
        e.jsxs("div", { className: "w95Btns", children: [e.jsx("i", { children: "_" }), e.jsx("i", { children: "□" }), e.jsx("i", { children: "×" })] })
      ] }),
      e.jsxs("div", { className: "w95Menu", children: [e.jsx("span", { children: "Файл" }), e.jsx("span", { children: "Правка" }), e.jsx("span", { children: "Вид" }), e.jsx("span", { children: "Справка" })] }),
      e.jsxs("div", { className: "w95Body", children: [
        row("hp", "Здоровье", q.hp),
        row("ar", "Броня", q.ar),
        q.food !== null && row("food", "Еда", q.food),
        q.water !== null && row("water", "Вода", q.water),
        e.jsx("div", { className: "w95Hr" }),
        e.jsxs("div", { className: "w95Line", children: [e.jsx("span", { children: "Деньги:" }), e.jsxs("b", { children: [De(q.cash), " ₽"] })] }),
        q.bank !== null && e.jsxs("div", { className: "w95Line", children: [e.jsx("span", { children: "В банке:" }), e.jsxs("b", { children: [De(q.bank), " ₽"] })] }),
        e.jsxs("div", { className: "w95Line w95Line--weapon", children: [
          e.jsx("span", { children: "Оружие:" }),
          !q.fist && e.jsx("img", { className: "w95WIcon", src: q.wicon, alt: "", draggable: "false" }),
          e.jsx("b", { children: q.fist ? "Кулаки" : q.wname }),
          !q.fist && e.jsxs("em", { children: [q.clip, "/", q.reserve] })
        ] })
      ] }),
      e.jsxs("div", { className: "w95Status", children: [
        e.jsxs("span", { children: ["Сервер: ", uazHudSrv(srv)] }),
        e.jsx("span", { children: clock }),
        e.jsx("i", { className: "w95Grip" })
      ] })
    ] })
  ] });
}

/* ---------------- 4. Минимализм ---------------- */
function uazHudMin({ s }) {
  const q = uazHudPrep(s);
  const stat = (key, label, val, cls) => e.jsxs("div", { className: "minStat minStat--" + cls, children: [
    e.jsxs("div", { className: "minStatHead", children: [e.jsx("span", { className: "minLabel", children: label }), e.jsx("b", { className: "minVal", children: val })] }),
    e.jsx("div", { className: "minBar", children: e.jsx("i", { style: { width: val + "%" } }) })
  ] }, key);
  return e.jsxs("div", { className: "uazHud uazHud--min", children: [
    stat("hp", "здоровье", q.hp, "hp"),
    stat("ar", "броня", q.ar, "ar"),
    q.food !== null && stat("food", "еда", q.food, "food"),
    q.water !== null && stat("water", "вода", q.water, "water"),
    e.jsx("div", { className: "minSep" }),
    e.jsxs("div", { className: "minMoney", children: [e.jsx("b", { children: De(q.cash) }), e.jsx("span", { children: "₽" })] }),
    q.bank !== null && e.jsxs("div", { className: "minBank", children: [e.jsx("span", { children: "в банке" }), e.jsxs("b", { children: [De(q.bank), " ₽"] })] }),
    !q.fist && e.jsxs("div", { className: "minWeapon", children: [e.jsx("span", { children: q.wname }), e.jsxs("b", { children: [q.clip, " / ", q.reserve] })] })
  ] });
}

/* ---------------- 5. Лесопромхоз: Переваловский ЛесПромХоз#3 (VK, «нищий дизайн 2000-х») ---------------- */
function uazLesGear() {
  const pts = [];
  const cx = 100, cy = 100, rOut = 96, rRoot = 80;
  const pr = (ang, r) => { const t = (ang * Math.PI) / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; };
  for (let i = 0; i < 12; i++) {
    const a = i * 30 - 90;
    pts.push(pr(a - 11, rRoot), pr(a - 7, rOut), pr(a + 7, rOut), pr(a + 11, rRoot));
  }
  return "M" + pts.map((p) => p[0].toFixed(2) + " " + p[1].toFixed(2)).join("L") + "Z";
}
function uazHudLes({ s, srv }) {
  const q = uazHudPrep(s);
  const row = (key, label, val, cls) => e.jsxs("div", { className: "lesRow lesRow--" + cls, children: [
    e.jsx("span", { className: "lesLabel", children: label }),
    e.jsx("div", { className: "lesTrack", children: e.jsx("i", { style: { width: val + "%" } }) }),
    e.jsx("b", { className: "lesVal", children: val + "%" })
  ] }, key);
  const gear = e.jsxs("svg", { viewBox: "0 0 200 200", className: "lesGear", children: [
    e.jsx("path", { d: uazLesGear(), fill: "#1c8a3c" }),
    e.jsx("circle", { cx: 100, cy: 100, r: 62.5, fill: "#ffffff" }),
    e.jsx("path", { d: "M100 40 L113 61 L87 61 Z", fill: "#1c8a3c" }),
    e.jsx("path", { d: "M100 53 L121 82 L79 82 Z", fill: "#1c8a3c" }),
    e.jsx("path", { d: "M100 72 L130 107 L70 107 Z", fill: "#1c8a3c" }),
    e.jsx("path", { d: "M100 104 L108 117 L92 117 Z", fill: "#1c8a3c" }),
    ...[79, 100, 121].flatMap((c) => [
      e.jsx("path", { d: "M" + (c - 6.5) + " 119 L" + (c + 6.5) + " 119 L" + (c + 9.5) + " 143 L" + (c - 9.5) + " 143 Z", fill: "#1c8a3c" }, "lo" + c),
      e.jsx("path", { d: "M" + (c - 3) + " 123.5 L" + (c + 3) + " 123.5 L" + (c + 4.8) + " 138.5 L" + (c - 4.8) + " 138.5 Z", fill: "#ffffff" }, "li" + c),
      e.jsx("rect", { x: c - 10.5, y: 146.5, width: 21, height: 4.8, rx: 0.8, fill: "#1c8a3c" }, "lb" + c)
    ])
  ] });
  return e.jsxs("div", { className: "uazHud uazHud--les", children: [
    e.jsxs("div", { className: "lesCard", children: [
      e.jsx("div", { className: "lesTop", children: "★ Добро пожаловать на наш сайт! ★" }),
      e.jsxs("div", { className: "lesHead", children: [
        e.jsx("div", { className: "lesLogo", children: gear }),
        e.jsxs("div", { className: "lesTitles", children: [
          e.jsx("span", { children: "Переваловский" }),
          e.jsxs("b", { children: ["ЛЕСПРОМХОЗ", e.jsx("i", { children: "#3" })] }),
          e.jsxs("em", { children: ["ЛПХ · УЧАСТОК №", uazHudSrv(srv)] })
        ] })
      ] }),
      e.jsxs("div", { className: "lesStats", children: [
        row("hp", "ЗДОРОВЬЕ", q.hp, "hp"),
        row("ar", "C2H5OH", q.ar, "ar"),
        q.food !== null && row("food", "КАРТОШКА", q.food, "food"),
        q.water !== null && row("water", "ЧИФИР", q.water, "water")
      ] }),
      e.jsxs("div", { className: "lesMoney", children: [
        e.jsxs("div", { children: [e.jsx("span", { children: "НАЛИЧКА" }), e.jsxs("b", { className: "lesCash", children: [De(q.cash), " ₽"] })] }),
        q.bank !== null && e.jsxs("div", { children: [e.jsx("span", { children: "В СБЕРКАССЕ" }), e.jsxs("b", { className: "lesBank", children: [De(q.bank), " ₽"] })] })
      ] }),
      e.jsxs("div", { className: "lesFoot", children: [
        e.jsxs("span", { children: ["ИНСТРУМЕНТ: ", q.fist ? "РУКИ" : q.wname] }),
        !q.fist && e.jsxs("b", { children: [q.clip, "/", q.reserve] })
      ] }),
      e.jsx("div", { className: "lesAd", children: "★ ДРОВА ★ ЗЕМЛЯ ★ КАРТОШКА ★ НАВОЗ ★ 24/7 ★" }),
      e.jsxs("div", { className: "lesBottom", children: [
        e.jsx("span", { children: "Вы посетитель №" }),
        e.jsx("b", { children: "000151" }),
        e.jsx("i", { children: "LPH EDITION · IE 6.0 · 800×600" })
      ] })
    ] })
  ] });
}

/* ---------------- 6. GTA IV ---------------- */
function uazHudGta4({ s }) {
  const q = uazHudPrep(s);
  return e.jsxs("div", { className: "uazHud uazHud--gta4", children: [
    !q.fist && e.jsxs("div", { className: "g4Weapon", children: [
      e.jsx("img", { className: "g4WeaponIcon", src: q.wicon, alt: "", draggable: "false" }),
      e.jsxs("b", { children: [q.clip, "-", q.reserve] })
    ] }),
    e.jsxs("div", { className: "g4Money", children: ["$", String(q.cash)] }),
    q.bank !== null && e.jsxs("div", { className: "g4Bank", children: ["$", String(q.bank)] }),
    e.jsxs("div", { className: "g4Bars", children: [
      e.jsx("div", { className: "g4Bar g4Bar--hp", children: e.jsx("i", { style: { width: q.hp + "%" } }) }),
      e.jsx("div", { className: "g4Bar g4Bar--ar", children: e.jsx("i", { style: { width: q.ar + "%" } }) }),
      q.food !== null && e.jsx("div", { className: "g4Bar g4Bar--food", children: e.jsx("i", { style: { width: q.food + "%" } }) }),
      q.water !== null && e.jsx("div", { className: "g4Bar g4Bar--water", children: e.jsx("i", { style: { width: q.water + "%" } }) })
    ] })
  ] });
}

/* ---------------- 7. GTA V ---------------- */
function uazHudGta5({ s }) {
  const q = uazHudPrep(s);
  const f = (n) => String(Math.max(0, Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return e.jsxs("div", { className: "uazHud uazHud--gta5", children: [
    !q.fist && e.jsxs("div", { className: "g5Weapon", children: [
      e.jsx("img", { className: "g5WeaponIcon", src: q.wicon, alt: "", draggable: "false" }),
      e.jsxs("b", { className: "g5Ammo", children: [q.clip, e.jsx("i", { children: "/ " + q.reserve })] })
    ] }),
    e.jsxs("div", { className: "g5Money", children: [e.jsx("i", { children: "$" }), f(q.cash)] }),
    q.bank !== null && e.jsxs("div", { className: "g5Bank", children: [e.jsx("span", { children: "BANK" }), e.jsx("i", { children: "$" }), f(q.bank)] }),
    e.jsxs("div", { className: "g5Bars", children: [
      e.jsx("div", { className: "g5Bar g5Bar--hp", children: e.jsx("i", { style: { width: q.hp + "%" } }) }),
      e.jsx("div", { className: "g5Bar g5Bar--ar", children: e.jsx("i", { style: { width: q.ar + "%" } }) }),
      q.food !== null && e.jsx("div", { className: "g5Bar g5Bar--food", children: e.jsx("i", { style: { width: q.food + "%" } }) }),
      q.water !== null && e.jsx("div", { className: "g5Bar g5Bar--water", children: e.jsx("i", { style: { width: q.water + "%" } }) })
    ] })
  ] });
}

function uazHudPanel({ pref, state }) {
  const srv = dt("client.server", "");
  const clock = uazHudClock();
  if (pref === 1) return e.jsx(uazHudSA, { s: state, clock });
  if (pref === 2) return e.jsx(uazHudGta4, { s: state });
  if (pref === 3) return e.jsx(uazHudGta5, { s: state });
  if (pref === 4) return e.jsx(uazHudUSSR, { s: state, srv });
  if (pref === 5) return e.jsx(uazHudWin, { s: state, srv, clock });
  if (pref === 6) return e.jsx(uazHudMin, { s: state });
  if (pref === 7) return e.jsx(uazHudLes, { s: state, srv });
  return null;
}

/* ---------------- v8: HUD dispatcher (replaces stock v8) ---------------- */
function v8() {
  const [s, t] = r.useState(!1), n = ai(), [i, a] = r.useState(null), [l, c] = r.useState(0), [o, m] = r.useState({ bank: null, food: null, water: null });
  const uazHudPref = uazHudUse().pref;
  const uazUiPref = uazUiUse().pref;
  r.useEffect(() => {
    const root = document.documentElement;
    const key = uazUiPref === 0 && uazHudPref > 0 ? UAZ_THEME_KEYS[uazHudPref] : "";
    if (key) root.setAttribute("data-lph-ui", key); else root.removeAttribute("data-lph-ui");
    /* radar canvas caches --green and --round on its first stroke: drop the cache so the ring follows the new theme */
    try { Bd = ""; Hd = -1; } catch (e) {}
  }, [uazHudPref, uazUiPref]);
  S("radar.layout", (y, C, x, j) => {
    if (j !== "circle" && j !== "square") return;
    const root = document.documentElement;
    if (root.getAttribute("data-lph-radar") !== j) root.setAttribute("data-lph-radar", j);
  });
  if (S("hud.show", (p) => t(p === "1")), S("hud.skin", (p) => c(Number(p) || 0)), S("hud.stats", (p, h, u) => { const f = (b) => (b === "" || b === void 0 ? null : Number(b)); m({ bank: f(p), food: f(h), water: f(u) }); }), S("hud.state", (p) => { const h = String(p ?? "").split(","), u = (f) => { const b = Number(h[f]); return Number.isFinite(b) ? b : 0; }; a({ health: u(0), armour: u(1), money: u(2), weapon: u(3), clip: u(4), ammo: u(5), online: u(6), id: u(7) }); }), !s || n || i === null) return null;
  const st = { health: i.health, armour: i.armour, cash: i.money, weapon: i.weapon, clip: i.clip, total: i.ammo, online: i.online, id: i.id, bank: o.bank, food: o.food, water: o.water };
  if (uazHudPref > 0) return e.jsxs(e.Fragment, { children: [e.jsx(uazHudPanel, { pref: uazHudPref, state: st }), e.jsx(Hb, {}), e.jsx(Bb, {})] });
  const d = tu[l] ?? tu[0];
  return e.jsxs(e.Fragment, { children: [e.jsx("div", { className: "hudShade" }), e.jsx(d, { state: st }), e.jsx(Hb, {}), e.jsx(Bb, {})] });
}
