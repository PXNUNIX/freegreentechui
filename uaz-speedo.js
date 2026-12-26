/* === Speedometer skins (custom): UAZ-469 / Classic / Modern / Gazelle / Truck ===
   Replaces the stock KG() speedometer component in App.js.
   Keeps the original event contract (speedo.show / speedo.state / speedo.flag)
   and the gear gate / train lever helpers (HG, DG, OG, zG, Si, ZG, M1, sr, l3, o3, Ka, WG, GG, jc, r3, c1, o1).
   In-game setting: pause menu -> Настройки -> Интерфейс -> Спидометр
     pref 0 = По классам авто, 1 = УАЗ-469, 2 = Стандартный
   ========================================================================= */
const uazClamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
const uazPolar = (deg, r, cx = 210, cy = 210) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
};
const uazArc = (r, a0, a1, cx = 210, cy = 210) => {
  const p0 = uazPolar(a0, r, cx, cy);
  const p1 = uazPolar(a1, r, cx, cy);
  const large = a1 - a0 > 180 ? 1 : 0;
  return "M" + p0[0].toFixed(2) + " " + p0[1].toFixed(2) + "A" + r + " " + r + " 0 " + large + " 1 " + p1[0].toFixed(2) + " " + p1[1].toFixed(2);
};
/* rotates local needle points around (cx,cy); returns coordinates (no SVG transform attributes) */
const uazSpin = (pts, deg, cx, cy, dx = 0, dy = 0) => {
  const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  return pts.map(([x, y]) => [cx + x * ca - y * sa + dx, cy + x * sa + y * ca + dy]);
};
const uazPoints = (pts) => pts.map((p) => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ");
const uazLine = (p0, p1) => "M" + p0[0].toFixed(2) + " " + p0[1].toFixed(2) + "L" + p1[0].toFixed(2) + " " + p1[1].toFixed(2);
const uazNeedle = [[0, -160], [5.4, -14], [3, 25], [0, 28], [-3, 25], [-5.4, -14]];
const uazFuelNeedle = [[0, -39], [2.8, -4], [1.5, 8], [-1.5, 8], [-2.8, -4]];

/* ------------------------------------------------------------------ */
/*  persistent preferences + learned "vehicle id -> model id" memory   */
/* ------------------------------------------------------------------ */
const UAZ_LS_PREF = "gt.uaz.pref", UAZ_LS_PREF_VER = "gt.uaz.pref.v", UAZ_LS_GAR = "gt.uaz.garage";
const uazStore = { pref: 0, shown: false, veh: -1, model: 0, lastModel: 0, lastVeh: -1, leftAt: 0, garage: {} };
try {
  const raw = window.localStorage.getItem(UAZ_LS_PREF);
  const pv = Number(window.localStorage.getItem(UAZ_LS_PREF_VER) || 0);
  let p = raw === null ? 0 : Number(raw);
  if (pv < 3) {
    /* v3 order: 0 = под стиль HUD, 1 = по классам, 2 = стандартный */
    if (raw !== null) p = pv < 2 ? (p === 2 ? 2 : 1) : (p === 1 ? 2 : 1);
    window.localStorage.setItem(UAZ_LS_PREF, String(p));
    window.localStorage.setItem(UAZ_LS_PREF_VER, "3");
  }
  if (p === 0 || p === 1 || p === 2) uazStore.pref = p;
} catch (e) {}
try {
  const g = JSON.parse(window.localStorage.getItem(UAZ_LS_GAR) || "null");
  if (g && typeof g === "object") {
    if (g.v && typeof g.v === "object") uazStore.garage = g.v;
    if (Number(g.lastModel) > 0) { uazStore.lastModel = Number(g.lastModel); uazStore.lastVeh = Number(g.lastVeh) || -1; }
  }
} catch (e) {}
const uazSubs = new Set();
function uazNotify() { uazSubs.forEach((fn) => { try { fn(); } catch (e) {} }); }
function uazSaveGarage() {
  try {
    window.localStorage.setItem(UAZ_LS_GAR, JSON.stringify({ v: uazStore.garage, lastModel: uazStore.lastModel, lastVeh: uazStore.lastVeh }));
  } catch (e) {}
}
function uazSetPref(v) {
  const n = Math.max(0, Math.min(2, Math.round(Number(v) || 0)));
  if (uazStore.pref === n) return;
  uazStore.pref = n;
  try { window.localStorage.setItem(UAZ_LS_PREF, String(n)); window.localStorage.setItem(UAZ_LS_PREF_VER, "3"); } catch (e) {}
  uazNotify();
}
function uazUseStore() {
  const [, f] = r.useState(0);
  r.useEffect(() => {
    const fn = () => f((x) => x + 1);
    uazSubs.add(fn);
    return () => { uazSubs.delete(fn); };
  }, []);
  return uazStore;
}
function uazLearn(vid, mid) {
  vid = Number(vid); mid = Number(mid);
  if (!(vid >= 0) || !(mid > 0)) return;
  const changed = uazStore.garage[vid] !== mid;
  uazStore.garage[vid] = mid;
  const ks = Object.keys(uazStore.garage);
  if (ks.length > 64) for (let i = 0; i < ks.length - 48; i++) delete uazStore.garage[ks[i]];
  let touched = false;
  if (uazStore.veh === vid && uazStore.model !== mid) { uazStore.model = mid; uazStore.lastModel = mid; touched = true; }
  if (changed || touched) uazSaveGarage();
  if (touched) uazNotify();
}
function uazSetActive(vid, mid) {
  vid = Number(vid); mid = Number(mid);
  if (!(vid >= 0) || !(mid > 0)) return;
  if (uazStore.veh === vid && uazStore.model === mid) return;
  uazStore.veh = vid; uazStore.model = mid; uazStore.lastModel = mid; uazStore.lastVeh = vid;
  uazSaveGarage();
  uazNotify();
}
function uazOnSpeedoShow(on) {
  if (uazStore.shown === on) return;
  uazStore.shown = on;
  if (on) {
    /* re-entered a vehicle within 20 s -> most likely the same car */
    if (uazStore.veh < 0 && uazStore.model === 0 && uazStore.lastModel > 0 && (Date.now() - uazStore.leftAt) < 20000) {
      uazStore.veh = uazStore.lastVeh; uazStore.model = uazStore.lastModel;
      uazNotify();
    }
  } else {
    if (uazStore.model > 0) { uazStore.lastModel = uazStore.model; uazStore.lastVeh = uazStore.veh; }
    uazStore.leftAt = Date.now();
    if (uazStore.model !== 0 || uazStore.veh !== -1) { uazStore.model = 0; uazStore.veh = -1; uazNotify(); }
  }
}

/* ------------------------------------------------------------------ */
/*  vehicle class map (model ids from greentech/vehicles.json)         */
/* ------------------------------------------------------------------ */
const uazClassMap = {};
const uazMark = (ids, cls) => { for (let i = 0; i < ids.length; i++) uazClassMap[ids[i]] = cls; };
/* UAZ + army + trains: army-green UAZ-469 panel */
uazMark([425, 422, 470, 599, 3804, 3805, 3839, 606, 958, 3831, 432, 456, 499], "low");
/* ГАЗели / фургоны / микроавтобусы */
uazMark([416, 427, 428, 440, 443, 457, 482, 508, 517, 518, 524, 525, 528, 551, 552, 573, 580, 609, 924, 3816, 3817, 3820, 3821, 3832, 3834], "gazelle");
/* фуры, тягачи, тяжёлая техника и автобусы */
uazMark([403, 406, 407, 408, 413, 423, 433, 514, 515, 544, 578, 601, 926, 927, 949, 951, 954, 955, 956, 3812, 3818, 3819, 3823, 3824, 3840, 3841, 3843, 483, 498, 588, 928, 3833, 3835, 3836, 3837, 3838, 537, 538, 449, 569], "truck");
/* низкий класс: ВАЗ/Лада, Москвич, Волга, ОКА, Нексия, Матиз, старые иномарки */
uazMark([404, 411, 438, 439, 467, 474, 489, 491, 492, 516, 526, 529, 566, 589, 600, 607, 612, 793, 910, 912, 913, 918, 920, 922, 931, 939, 3801, 3802, 3808, 3809, 3859], "low");
/* мото, лодки, авиация, спецтехника, прицепы -> родной спидометр */
uazMark([448, 461, 462, 463, 468, 471, 481, 509, 510, 521, 522, 523, 581, 586, 1196, 1199, 1200, 1201, 1202, 3827, 3860, 3861,
  417, 446, 447, 452, 453, 454, 460, 472, 473, 484, 493, 519, 520, 563, 583, 592, 593, 595,
  441, 464, 465, 469, 476, 487, 488, 497, 501, 511, 512, 513, 548, 564, 577, 594,
  455, 485, 486, 500, 530, 531, 532, 539, 553, 571, 572, 3842,
  435, 450, 570, 584, 590, 591, 608, 610, 611], "other");
const uazClassOf = (mid) => uazClassMap[Number(mid)] || "mid";

/* ------------------------------------------------------------------ */
/*  shared SVG builders                                               */
/* ------------------------------------------------------------------ */
function uazDefs(pal) {
  return e.jsxs("defs", { children: [
    e.jsxs("radialGradient", { id: "uazFaceG", cx: "50%", cy: "44%", r: "62%", children: pal.face.map((s) => e.jsx("stop", { offset: s[0], stopColor: s[1] }, s[0])) }),
    e.jsxs("linearGradient", { id: "uazSteelG", x1: "0", y1: "0", x2: "1", y2: "1", children: pal.steel.map((s) => e.jsx("stop", { offset: s[0], stopColor: s[1] }, s[0])) }),
    e.jsxs("linearGradient", { id: "uazRimG", x1: "0", y1: "0", x2: "0", y2: "1", children: pal.rim.map((s) => e.jsx("stop", { offset: s[0], stopColor: s[1] }, s[0])) }),
    e.jsxs("radialGradient", { id: "uazHubG", cx: "38%", cy: "34%", r: "75%", children: pal.hub.map((s) => e.jsx("stop", { offset: s[0], stopColor: s[1] }, s[0])) }),
    e.jsxs("linearGradient", { id: "uazNeedleG", x1: "0", y1: "0", x2: "0", y2: "1", children: pal.needle.map((s) => e.jsx("stop", { offset: s[0], stopColor: s[1] }, s[0])) }),
    e.jsxs("linearGradient", { id: "uazGlareG", x1: "0", y1: "0", x2: "1", y2: "1", children: [
      e.jsx("stop", { offset: "0", stopColor: "#ffffff", stopOpacity: pal.glare || ".11" }),
      e.jsx("stop", { offset: ".55", stopColor: "#ffffff", stopOpacity: ".02" }),
      e.jsx("stop", { offset: "1", stopColor: "#ffffff", stopOpacity: "0" })
    ] }),
    e.jsxs("linearGradient", { id: "uazOdoShadeG", x1: "0", y1: "0", x2: "0", y2: "1", children: [
      e.jsx("stop", { offset: "0", stopColor: "#000", stopOpacity: ".78" }),
      e.jsx("stop", { offset: ".32", stopColor: "#000", stopOpacity: "0" }),
      e.jsx("stop", { offset: ".68", stopColor: "#000", stopOpacity: "0" }),
      e.jsx("stop", { offset: "1", stopColor: "#000", stopOpacity: ".78" })
    ] }),
    e.jsxs("radialGradient", { id: "uazBeamGlowG", children: [
      e.jsx("stop", { offset: "0", stopColor: "#6fb0ff", stopOpacity: ".75" }),
      e.jsx("stop", { offset: ".5", stopColor: "#4f8dff", stopOpacity: ".3" }),
      e.jsx("stop", { offset: "1", stopColor: "#4f8dff", stopOpacity: "0" })
    ] }),
    e.jsxs("linearGradient", { id: "uazGreenZoneG", x1: "0", y1: "0", x2: "1", y2: "0", children: [
      e.jsx("stop", { offset: "0", stopColor: "#3fd06a" }),
      e.jsx("stop", { offset: "1", stopColor: "#8be25a" })
    ] }),
    e.jsx("clipPath", { id: "uazFaceClip", children: e.jsx("circle", { cx: 210, cy: 210, r: 184 }) })
  ] });
}
function uazMakeTicks(o) {
  const arr = [];
  const n = Math.round(o.max / o.step);
  for (let q = 0; q <= n; q++) {
    const ang = o.start + (o.sweep * q) / n;
    const major = q % o.majorEvery === 0;
    const medium = !major && q % o.mediumEvery === 0;
    const rIn = major ? o.rMajor : medium ? o.rMed : o.rMin;
    const p1 = uazPolar(ang, o.rOut, o.cx, o.cy), p2 = uazPolar(ang, rIn, o.cx, o.cy);
    arr.push(e.jsx("line", {
      className: o.cls + " " + o.cls + "--" + (major ? "major" : medium ? "medium" : "minor"),
      x1: p1[0].toFixed(2), y1: p1[1].toFixed(2), x2: p2[0].toFixed(2), y2: p2[1].toFixed(2)
    }, o.key + q));
  }
  return arr;
}
function uazMakeNums(o) {
  const arr = [];
  for (let v = o.from || 0; v <= o.max; v += o.step) {
    const ang = o.start + (o.sweep * v) / o.max;
    const p = uazPolar(ang, o.r, o.cx, o.cy);
    arr.push(e.jsx("text", { className: o.cls, x: p[0].toFixed(2), y: p[1].toFixed(2), children: v }, o.key + v));
  }
  return arr;
}
const uazOdoEls = (odo) => {
  const arr = [1, 2, 3, 4, 5].map((i) => e.jsx("line", { className: "uazOdoSep", x1: 153 + 19 * i, y1: 300, x2: 153 + 19 * i, y2: 332 }, "us" + i));
  odo.split("").forEach((ch, i) => arr.push(e.jsx("text", { className: "uazOdoDigit", x: (162.5 + 19 * i).toFixed(1), y: 316.5, children: ch }, "ud" + i)));
  return arr;
};
const uazBeamEls = (tlight, key) => [
  e.jsx("circle", { className: "uazBeamHalo", cx: 210, cy: 268, r: 30, fill: "url(#uazBeamGlowG)", opacity: tlight ? 1 : 0 }, key + "h"),
  e.jsx("circle", { className: "uazBeamCap", cx: 210, cy: 268, r: 15, fill: "#0b0d08", stroke: "#e9e3cf", strokeOpacity: .35, strokeWidth: 1.6 }, key + "c"),
  e.jsx("circle", { className: "uazBeamLens", cx: 210, cy: 268, r: 10.5, fill: tlight ? "#5aa2ff" : "#1a2a55" }, key + "l"),
  e.jsx("ellipse", { className: "uazBeamGlint", cx: 206.4, cy: 264.4, rx: 4.2, ry: 2.4, fill: "#fff", opacity: .28 }, key + "g")
];
const uazGlareEls = (key) => e.jsxs("g", { clipPath: "url(#uazFaceClip)", children: [
  e.jsx("path", { d: "M-10 180 L150 -10 L235 -10 L-10 300 Z", fill: "url(#uazGlareG)" }),
  e.jsx("path", { d: "M262 -10 L282 -10 L40 360 L20 360 Z", fill: "#fff", opacity: .025 })
] }, key);
const uazNeedleEls = (T, key) => [
  e.jsx("polygon", { points: T.nShadow, fill: "#000", opacity: .45 }, key + "s"),
  e.jsx("polygon", { className: "uazNeedleBlade", points: T.nBlade }, key + "b"),
  e.jsx("path", { d: T.nGlint, stroke: "#ffb199", strokeOpacity: .5, strokeWidth: 1.2, fill: "none" }, key + "g"),
  e.jsx("circle", { cx: 210, cy: 210, r: 27, fill: "#0a0b08", opacity: .65 }, key + "h0"),
  e.jsx("circle", { cx: 210, cy: 210, r: 24, fill: "url(#uazHubG)", stroke: "#070806", strokeWidth: 2 }, key + "h1"),
  e.jsx("circle", { cx: 210, cy: 210, r: 14.5, fill: "#15170f", stroke: "#fff", strokeOpacity: .14, strokeWidth: 1.2 }, key + "h2"),
  e.jsx("circle", { cx: 210, cy: 210, r: 4.6, fill: "#c7a252", stroke: "#4a3a17", strokeWidth: 1.2 }, key + "h3")
];

/* ------------------------------------------------------------------ */
/*  palettes                                                          */
/* ------------------------------------------------------------------ */
const CLS_PAL = {
  face: [["0%", "#1d1d1f"], ["58%", "#0d0d0e"], ["100%", "#050506"]],
  steel: [["0", "#6d6d6d"], [".12", "#d7d7d4"], [".28", "#ffffff"], [".45", "#9a9a97"], [".6", "#4f4f4d"], [".8", "#c2c2bd"], ["1", "#3a3a38"]],
  rim: [["0", "#2f2f31"], [".5", "#161617"], ["1", "#08080a"]],
  hub: [["0", "#dcdcd6"], [".45", "#6f6f6b"], ["1", "#1c1c1b"]],
  needle: [["0", "#ff8a3d"], [".55", "#f04e1c"], ["1", "#c42c0c"]],
  glare: ".12"
};
const GAZ_PAL = {
  face: [["0%", "#1e272b"], ["58%", "#0d1316"], ["100%", "#06090a"]],
  steel: [["0", "#5a6368"], [".16", "#aab4b8"], [".3", "#d7dfe2"], [".46", "#7f898e"], [".62", "#3e4549"], [".82", "#97a1a5"], ["1", "#33393d"]],
  rim: [["0", "#3b4449"], [".5", "#232a2d"], ["1", "#11171a"]],
  hub: [["0", "#b9c2c5"], [".45", "#556066"], ["1", "#191e21"]],
  needle: [["0", "#ff7442"], [".55", "#e83e1e"], ["1", "#b6250f"]]
};
const TRK_PAL = {
  face: [["0%", "#231d15"], ["58%", "#120f0a"], ["100%", "#070605"]],
  steel: [["0", "#2b2e31"], [".16", "#8b9095"], [".3", "#c6ccd0"], [".46", "#565b60"], [".62", "#1e2124"], [".82", "#7c8288"], ["1", "#15171a"]],
  rim: [["0", "#2e3438"], [".5", "#171b1e"], ["1", "#0a0c0e"]],
  hub: [["0", "#b3ad9d"], [".45", "#4a463a"], ["1", "#17150f"]],
  needle: [["0", "#ffb23e"], [".55", "#ff7a1a"], ["1", "#d94e0a"]],
  glare: ".08"
};

/* ------------------------------------------------------------------ */
/*  main dial builders (viewBox 0 0 420 420)                           */
/* ------------------------------------------------------------------ */
function uazDialCls(T, N) {
  const ticks = uazMakeTicks({ cx: 210, cy: 210, start: -125, sweep: 250, max: 180, step: 5, rOut: 176, rMajor: 150, rMed: 159, rMin: 165, majorEvery: 4, mediumEvery: 2, cls: "uazTick", key: "ct" });
  const nums = uazMakeNums({ cx: 210, cy: 210, start: -125, sweep: 250, max: 180, step: 20, r: 124, cls: "uazNum", key: "cn" });
  return [
    uazDefs(CLS_PAL),
    e.jsx("circle", { cx: 210, cy: 210, r: 207.5, fill: "url(#uazRimG)", stroke: "#000", strokeWidth: 2.5 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 194.5, fill: "none", stroke: "url(#uazSteelG)", strokeWidth: 11 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 188, fill: "none", stroke: "#000", strokeOpacity: .8, strokeWidth: 2 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 184, fill: "url(#uazFaceG)" }),
    e.jsx("path", { className: "uazArcThin", d: uazArc(178, -125, 125) }),
    e.jsx("path", { className: "uazArcSoft", d: uazArc(147, -125, 125) }),
    ticks, nums,
    uazBeamEls(N.tlight, "cb"),
    e.jsx("rect", { className: "uazOdoFrame", x: 153, y: 298, width: 114, height: 34, rx: 5 }),
    uazOdoEls(T.odo),
    e.jsx("rect", { x: 153, y: 298, width: 114, height: 34, rx: 5, fill: "url(#uazOdoShadeG)", pointerEvents: "none" }),
    e.jsx("text", { className: "uazUnit", x: 210, y: 360, children: "КМ/Ч" }),
    uazGlareEls("cg"),
    uazNeedleEls(T, "cn")
  ];
}
function uazDialGaz(T, N) {
  const ticks = uazMakeTicks({ cx: 210, cy: 210, start: -125, sweep: 250, max: 160, step: 5, rOut: 176, rMajor: 150, rMed: 159, rMin: 165, majorEvery: 4, mediumEvery: 2, cls: "uazTick", key: "gt" });
  const nums = uazMakeNums({ cx: 210, cy: 210, start: -125, sweep: 250, max: 160, step: 20, r: 124, cls: "uazNum", key: "gn" });
  return [
    uazDefs(GAZ_PAL),
    e.jsx("circle", { cx: 210, cy: 210, r: 207.5, fill: "url(#uazRimG)", stroke: "#0a0c07", strokeWidth: 2.5 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 195.5, fill: "none", stroke: "url(#uazSteelG)", strokeWidth: 9 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 188, fill: "none", stroke: "#000", strokeOpacity: .75, strokeWidth: 2 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 184, fill: "url(#uazFaceG)" }),
    e.jsx("path", { className: "uazArcThin", d: uazArc(178, -125, 125) }),
    e.jsx("path", { className: "uazArcSoft", d: uazArc(147, -125, 125) }),
    ticks, nums,
    uazBeamEls(N.tlight, "gb"),
    e.jsx("rect", { className: "uazOdoFrame", x: 153, y: 298, width: 114, height: 34, rx: 5 }),
    uazOdoEls(T.odo),
    e.jsx("rect", { x: 153, y: 298, width: 114, height: 34, rx: 5, fill: "url(#uazOdoShadeG)", pointerEvents: "none" }),
    e.jsx("text", { className: "uazUnit", x: 210, y: 360, children: "КМ/Ч" }),
    uazGlareEls("gg"),
    uazNeedleEls(T, "gn")
  ];
}
function uazDialTrk(T, N) {
  const start = -130, sweep = 260, max = 120;
  const ang = (v) => start + (sweep * v) / max;
  const ticks = uazMakeTicks({ cx: 210, cy: 210, start, sweep, max, step: 5, rOut: 173, rMajor: 145, rMed: 155, rMin: 162, majorEvery: 4, mediumEvery: 2, cls: "uazTick", key: "kt" });
  const nums = uazMakeNums({ cx: 210, cy: 210, start, sweep, max, step: 20, r: 119, cls: "uazNum", key: "kn" });
  return [
    uazDefs(TRK_PAL),
    e.jsx("circle", { cx: 210, cy: 210, r: 207.5, fill: "url(#uazRimG)", stroke: "#07080a", strokeWidth: 2.5 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 194.5, fill: "none", stroke: "url(#uazSteelG)", strokeWidth: 11 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 188, fill: "none", stroke: "#000", strokeOpacity: .8, strokeWidth: 2 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 184, fill: "url(#uazFaceG)" }),
    e.jsx("path", { className: "trkZone", d: uazArc(179.5, ang(70), ang(90)), stroke: "#4fd66e" }),
    e.jsx("path", { className: "trkZone", d: uazArc(179.5, ang(90), ang(120)), stroke: "#ff4f38" }),
    e.jsx("path", { className: "uazArcSoft", d: uazArc(142, start, start + sweep) }),
    ticks, nums,
    uazBeamEls(N.tlight, "kb"),
    e.jsx("rect", { className: "uazOdoFrame", x: 153, y: 298, width: 114, height: 34, rx: 5 }),
    uazOdoEls(T.odo),
    e.jsx("rect", { x: 153, y: 298, width: 114, height: 34, rx: 5, fill: "url(#uazOdoShadeG)", pointerEvents: "none" }),
    e.jsx("text", { className: "uazUnit", x: 210, y: 359, children: "КМ/Ч" }),
    uazGlareEls("kg"),
    uazNeedleEls(T, "kn")
  ];
}

const HSA_PAL = {
  face: [["0%", "#1c1c1c"], ["58%", "#0d0d0d"], ["100%", "#050505"]],
  steel: [["0", "#3c3c3c"], [".16", "#8e8e8e"], [".3", "#d6d6d6"], [".46", "#5e5e5e"], [".62", "#252525"], [".82", "#a6a6a6"], ["1", "#1a1a1a"]],
  rim: [["0", "#282828"], [".5", "#141414"], ["1", "#070707"]],
  hub: [["0", "#cfcfcf"], [".45", "#5f5f5f"], ["1", "#161616"]],
  needle: [["0", "#a6ee72"], [".55", "#5cc043"], ["1", "#2e7a20"]]
};
const H4_PAL = {
  face: [["0%", "#181818"], ["58%", "#0c0c0c"], ["100%", "#040404"]],
  steel: [["0", "#2c2c2e"], [".16", "#8a8a8f"], [".3", "#d2d2d6"], [".46", "#57575b"], [".62", "#1f1f22"], [".82", "#85858a"], ["1", "#151517"]],
  rim: [["0", "#222224"], [".5", "#121213"], ["1", "#070708"]],
  hub: [["0", "#c9c9cc"], [".45", "#57575b"], ["1", "#141416"]],
  needle: [["0", "#c9ec7a"], [".55", "#8ab53e"], ["1", "#4f6e1e"]]
};
const USSR_PAL = {
  face: [["0%", "#8a1c15"], ["55%", "#5c100c"], ["100%", "#2e0705"]],
  steel: [["0", "#7a5a22"], [".14", "#e8c463"], [".3", "#fff2c4"], [".46", "#b58c3e"], [".62", "#5e4218"], [".82", "#e0bb5c"], ["1", "#4a3211"]],
  rim: [["0", "#6a130e"], [".5", "#3e0a08"], ["1", "#1e0504"]],
  hub: [["0", "#fff0b8"], [".45", "#c9973a"], ["1", "#5a3a10"]],
  needle: [["0", "#fff6dc"], [".55", "#f2c75c"], ["1", "#c08a26"]],
  glare: ".14"
};
function uazDialHsa(T, N) {
  const ticks = uazMakeTicks({ cx: 210, cy: 210, start: -125, sweep: 250, max: 240, step: 10, rOut: 176, rMajor: 150, rMed: 159, rMin: 165, majorEvery: 4, mediumEvery: 2, cls: "uazTick", key: "st" });
  const nums = uazMakeNums({ cx: 210, cy: 210, start: -125, sweep: 250, max: 240, step: 40, r: 124, cls: "uazNum", key: "sn" });
  return [
    uazDefs(HSA_PAL),
    e.jsx("circle", { cx: 210, cy: 210, r: 207.5, fill: "url(#uazRimG)", stroke: "#000", strokeWidth: 2.5 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 194.5, fill: "none", stroke: "url(#uazSteelG)", strokeWidth: 11 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 188, fill: "none", stroke: "#000", strokeOpacity: .8, strokeWidth: 2 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 184, fill: "url(#uazFaceG)" }),
    e.jsx("path", { className: "uazArcThin", d: uazArc(178, -125, 125) }),
    e.jsx("path", { className: "uazArcSoft", d: uazArc(144, -125, 125) }),
    ticks, nums,
    uazBeamEls(N.tlight, "sb"),
    e.jsx("rect", { className: "uazOdoFrame", x: 153, y: 298, width: 114, height: 34, rx: 5 }),
    uazOdoEls(T.odo),
    e.jsx("rect", { x: 153, y: 298, width: 114, height: 34, rx: 5, fill: "url(#uazOdoShadeG)", pointerEvents: "none" }),
    e.jsx("text", { className: "uazUnit", x: 210, y: 359, children: "КМ/Ч" }),
    uazGlareEls("sg"),
    uazNeedleEls(T, "sn")
  ];
}
function uazDialH4(T, N) {
  const ticks = uazMakeTicks({ cx: 210, cy: 210, start: -125, sweep: 250, max: 240, step: 10, rOut: 176, rMajor: 150, rMed: 159, rMin: 165, majorEvery: 4, mediumEvery: 2, cls: "uazTick", key: "qt" });
  const nums = uazMakeNums({ cx: 210, cy: 210, start: -125, sweep: 250, max: 240, step: 40, r: 124, cls: "uazNum", key: "qn" });
  return [
    uazDefs(H4_PAL),
    e.jsx("circle", { cx: 210, cy: 210, r: 207.5, fill: "url(#uazRimG)", stroke: "#000", strokeWidth: 2.5 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 194.5, fill: "none", stroke: "url(#uazSteelG)", strokeWidth: 11 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 188, fill: "none", stroke: "#000", strokeOpacity: .8, strokeWidth: 2 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 184, fill: "url(#uazFaceG)" }),
    e.jsx("path", { className: "uazArcThin", d: uazArc(178, -125, 125) }),
    e.jsx("path", { className: "uazArcSoft", d: uazArc(144, -125, 125) }),
    ticks, nums,
    uazBeamEls(N.tlight, "qb"),
    e.jsx("rect", { className: "uazOdoFrame", x: 153, y: 298, width: 114, height: 34, rx: 5 }),
    uazOdoEls(T.odo),
    e.jsx("rect", { x: 153, y: 298, width: 114, height: 34, rx: 5, fill: "url(#uazOdoShadeG)", pointerEvents: "none" }),
    e.jsx("text", { className: "uazUnit", x: 210, y: 359, children: "КМ/Ч" }),
    uazGlareEls("qg"),
    uazNeedleEls(T, "qn")
  ];
}
function uazDialUssr(T, N) {
  const ticks = uazMakeTicks({ cx: 210, cy: 210, start: -125, sweep: 250, max: 180, step: 5, rOut: 176, rMajor: 150, rMed: 159, rMin: 165, majorEvery: 4, mediumEvery: 2, cls: "uazTick", key: "vt" });
  const nums = uazMakeNums({ cx: 210, cy: 210, start: -125, sweep: 250, max: 180, step: 20, r: 124, cls: "uazNum", key: "vn" });
  return [
    uazDefs(USSR_PAL),
    e.jsx("circle", { cx: 210, cy: 210, r: 207.5, fill: "url(#uazRimG)", stroke: "#1c0504", strokeWidth: 2.5 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 194.5, fill: "none", stroke: "url(#uazSteelG)", strokeWidth: 11 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 188, fill: "none", stroke: "#2a0605", strokeOpacity: .85, strokeWidth: 2 }),
    e.jsx("circle", { cx: 210, cy: 210, r: 184, fill: "url(#uazFaceG)" }),
    e.jsx("path", { className: "uazArcThin", d: uazArc(178, -125, 125) }),
    e.jsx("path", { className: "uazArcSoft", d: uazArc(144, -125, 125) }),
    ticks, nums,
    e.jsx("path", { className: "uazStar", d: "M210 114 L214.1 125.3 L226.2 125.8 L216.7 133.2 L220 144.8 L210 138 L200 144.8 L203.3 133.2 L193.8 125.8 L205.9 125.3 Z" }),
    uazBeamEls(N.tlight, "vb"),
    e.jsx("rect", { className: "uazOdoFrame", x: 153, y: 298, width: 114, height: 34, rx: 5 }),
    uazOdoEls(T.odo),
    e.jsx("rect", { x: 153, y: 298, width: 114, height: 34, rx: 5, fill: "url(#uazOdoShadeG)", pointerEvents: "none" }),
    e.jsx("text", { className: "uazUnit", x: 210, y: 359, children: "КМ/Ч" }),
    uazGlareEls("vg"),
    uazNeedleEls(T, "vn")
  ];
}

/* ------------------------------------------------------------------ */
/*  small fuel gauge (viewBox 0 0 120 126)                            */
/* ------------------------------------------------------------------ */
function uazFuelEls(hasFuel, fuelLow, fuel, fuelAngle, fBlade, fShadow) {
  const fticks = [];
  for (let q = 0; q <= 10; q++) {
    const ang = -55 + q * 11;
    const major = q % 5 === 0;
    const a1 = uazPolar(ang, 40, 60, 78), a2 = uazPolar(ang, major ? 33 : 35.6, 60, 78);
    fticks.push(e.jsx("line", {
      className: "uazFuelTick" + (major ? "" : " uazFuelTick--minor"),
      x1: a1[0].toFixed(2), y1: a1[1].toFixed(2), x2: a2[0].toFixed(2), y2: a2[1].toFixed(2)
    }, "ft" + q));
  }
  const flabels = [["0", -55], ["½", 0], ["П", 55]].map(([txt, ang], idx) => {
    const a1 = uazPolar(ang, 24.5, 60, 78);
    return e.jsx("text", { className: "uazFuelNum", x: a1[0].toFixed(2), y: a1[1].toFixed(2), children: txt }, "fl" + idx);
  });
  return [
    e.jsx("circle", { cx: 60, cy: 62, r: 57, fill: "url(#uazRimG)", stroke: "#0a0c07", strokeWidth: 2 }),
    e.jsx("circle", { cx: 60, cy: 62, r: 52.5, fill: "none", stroke: "url(#uazSteelG)", strokeWidth: 5.5 }),
    e.jsx("circle", { cx: 60, cy: 62, r: 48.6, fill: "none", stroke: "#000", strokeOpacity: .7, strokeWidth: 1.5 }),
    e.jsx("circle", { cx: 60, cy: 62, r: 47.4, fill: "url(#uazFaceG)" }),
    e.jsx("text", { className: "uazFuelCap", x: 60, y: 32, children: "БЕНЗИН" }),
    fticks, flabels,
    e.jsx("text", { className: "uazFuelPct", x: 60, y: 100, children: hasFuel ? Math.round(fuel) + "%" : "—" }),
    e.jsx("polygon", { points: fShadow, fill: "#000", opacity: .45 }),
    e.jsx("polygon", { points: fBlade, fill: "url(#uazNeedleG)" }),
    e.jsx("circle", { cx: 60, cy: 78, r: 8, fill: "#0a0b08", opacity: .6 }),
    e.jsx("circle", { cx: 60, cy: 78, r: 7, fill: "url(#uazHubG)", stroke: "#070806", strokeWidth: 1.4 }),
    e.jsx("circle", { cx: 60, cy: 78, r: 2.3, fill: "#c7a252", stroke: "#4a3a17", strokeWidth: .8 })
  ];
}

/* ------------------------------------------------------------------ */
/*  round-panel composite (cls / gaz / trk / hsa / h4 / ussr)          */
/* ------------------------------------------------------------------ */
function uazRoundPanel({ v, T, N }) {
  const dial = v === "gaz" ? uazDialGaz(T, N) : v === "trk" ? uazDialTrk(T, N) : v === "hsa" ? uazDialHsa(T, N) : v === "h4" ? uazDialH4(T, N) : v === "ussr" ? uazDialUssr(T, N) : uazDialCls(T, N);
  const lensFuel = e.jsxs("svg", { className: "speedoLamp", viewBox: "0 0 24 24", strokeWidth: "1.8", children: [
    e.jsx("path", { d: "M4.4 20.6V5.4a2.4 2.4 0 0 1 2.4-2.4h4.4a2.4 2.4 0 0 1 2.4 2.4v15.2" }),
    e.jsx("path", { d: "M3 20.6h12.6M7 6.6h4.6v3.8H7z" }),
    e.jsx("path", { d: "M13.6 8.6h3.2a1.8 1.8 0 0 1 1.8 1.8v6a1.6 1.6 0 0 0 3.2 0V8.4l-3-3" })
  ] });
  return e.jsxs("div", { className: "uazPanel v-" + v, children: [
    e.jsx("i", { className: "uazBolt uazBolt--tl" }),
    e.jsx("i", { className: "uazBolt uazBolt--tr" }),
    e.jsx("i", { className: "uazBolt uazBolt--bl" }),
    e.jsx("i", { className: "uazBolt uazBolt--br" }),
    e.jsxs("div", { className: "uazSpeedo", children: [
      e.jsxs("svg", { className: "uazDial", viewBox: "0 0 420 420", role: "img", "aria-label": "Спидометр", children: dial })
    ] }),
    e.jsxs("div", { className: "uazSide", children: [
      e.jsxs("div", { className: "uazFuel" + (T.fuelLow ? " is-low" : "") + (T.hasFuel ? "" : " is-na"), children: [
        e.jsx("svg", { className: "uazFuelDial", viewBox: "0 0 120 126", role: "img", "aria-label": "Уровень топлива", children: uazFuelEls(T.hasFuel, T.fuelLow, T.fuel, T.fuelAngle, T.fBlade, T.fShadow) })
      ] }),
      e.jsxs("div", { className: "uazLamps", children: [
        e.jsx("span", { className: "uazLens uazLens--green" + (N.turnLeft ? " on" : ""), children: e.jsx(Si, { name: "turn", lit: N.turnLeft, flip: true }) }),
        e.jsx("span", { className: "uazLens uazLens--green" + (N.turnRight ? " on" : ""), children: e.jsx(Si, { name: "turn", lit: N.turnRight }) }),
        e.jsx("span", { className: "uazLens uazLens--green" + (N.light ? " on" : ""), children: e.jsx(Si, { name: "light", lit: N.light }) }),
        e.jsx("span", { className: "uazLens uazLens--green" + (N.belt ? " on" : ""), children: e.jsx(Si, { name: "belt", lit: N.belt }) }),
        e.jsx("span", { className: "uazLens uazLens--amber" + (N.engine ? " on" : ""), children: e.jsx(Si, { name: "engine", lit: N.engine }) }),
        e.jsx("span", { className: "uazLens uazLens--red" + (T.fuelLow ? " on" : ""), children: lensFuel })
      ] })
    ] })
  ] });
}

/* ------------------------------------------------------------------ */
/*  modern digital-analog panel (middle class)                        */
/* ------------------------------------------------------------------ */
function uazMidPanel({ T, N, g5 }) {
  const max = 240, start = -125, sweep = 250, cx = 260, cy = 178, R = 136;
  const frac = uazClamp01(T.speed / max);
  const tip = uazPolar(start + sweep * frac, R, cx, cy);
  const ticks = uazMakeTicks({ cx, cy, start, sweep, max, step: 10, rOut: R, rMajor: R - 16, rMed: R - 8, rMin: R - 4, majorEvery: 4, mediumEvery: 2, cls: "midTick", key: "mt" });
  const nums = uazMakeNums({ cx, cy, start, sweep, max, step: 40, r: R - 26, cls: "midNum", key: "mn" });
  const lensFuel = e.jsxs("svg", { className: "speedoLamp", viewBox: "0 0 24 24", strokeWidth: "1.8", children: [
    e.jsx("path", { d: "M4.4 20.6V5.4a2.4 2.4 0 0 1 2.4-2.4h4.4a2.4 2.4 0 0 1 2.4 2.4v15.2" }),
    e.jsx("path", { d: "M3 20.6h12.6M7 6.6h4.6v3.8H7z" }),
    e.jsx("path", { d: "M13.6 8.6h3.2a1.8 1.8 0 0 1 1.8 1.8v6a1.6 1.6 0 0 0 3.2 0V8.4l-3-3" })
  ] });
  const pct = T.hasFuel ? Math.round(Math.max(0, Math.min(100, T.fuel))) : 0;
  return e.jsxs("div", { className: "uazPanelMid" + (g5 ? " v-g5" : ""), children: [
    e.jsxs("div", { className: "midHead", children: [
      e.jsxs("div", { className: "midBrand", children: [e.jsx("b", { children: "DIGITAL" }), e.jsx("span", { children: "СПИДОМЕТР" })] }),
      e.jsxs("div", { className: "midGear" + (T.g ? "" : " is-off"), children: [
        e.jsx("b", { children: T.g ? (T.b || "—") : "—" }),
        e.jsx("i", { children: T.f === "automatic" ? "АКПП" : T.f === "manual" ? "МКПП" : "ПАРК" })
      ] }),
      e.jsxs("div", { className: "midLamps", children: [
        e.jsx("span", { className: "midLamp midLamp--green" + (N.turnLeft ? " on" : ""), children: e.jsx(Si, { name: "turn", lit: N.turnLeft, flip: true }) }),
        e.jsx("span", { className: "midLamp midLamp--green" + (N.turnRight ? " on" : ""), children: e.jsx(Si, { name: "turn", lit: N.turnRight }) }),
        e.jsx("span", { className: "midLamp midLamp--green" + (N.light ? " on" : ""), children: e.jsx(Si, { name: "light", lit: N.light }) }),
        e.jsx("span", { className: "midLamp midLamp--green" + (N.belt ? " on" : ""), children: e.jsx(Si, { name: "belt", lit: N.belt }) }),
        e.jsx("span", { className: "midLamp midLamp--amber" + (N.engine ? " on" : ""), children: e.jsx(Si, { name: "engine", lit: N.engine }) }),
        e.jsx("span", { className: "midLamp midLamp--red" + (T.fuelLow ? " on" : ""), children: lensFuel })
      ] })
    ] }),
    e.jsxs("div", { className: "midGaugeWrap", children: [
      e.jsxs("svg", { className: "midGauge", viewBox: "0 0 520 270", role: "img", "aria-label": "Спидометр", children: [
        e.jsxs("defs", { children: [
          e.jsxs("linearGradient", { id: "midArcG", x1: "0", y1: "1", x2: "1", y2: "1", children: [
            e.jsx("stop", { offset: "0", stopColor: "#2b8cff" }),
            e.jsx("stop", { offset: ".55", stopColor: "#43ccff" }),
            e.jsx("stop", { offset: "1", stopColor: "#d9f7ff" })
          ] }),
          e.jsx("radialGradient", { id: "midGlowG", cx: "50%", cy: "50%", r: "50%", children: [
            e.jsx("stop", { offset: "0", stopColor: "#4fd6ff", stopOpacity: ".22" }),
            e.jsx("stop", { offset: "1", stopColor: "#4fd6ff", stopOpacity: "0" })
          ] }),
          g5 && e.jsxs("linearGradient", { id: "g5ArcG", x1: "0", y1: "1", x2: "1", y2: "1", children: [
            e.jsx("stop", { offset: "0", stopColor: "#4f9a2a" }),
            e.jsx("stop", { offset: ".6", stopColor: "#7cc243" }),
            e.jsx("stop", { offset: "1", stopColor: "#d6f5b0" })
          ] }),
          g5 && e.jsxs("radialGradient", { id: "g5GlowG", cx: "50%", cy: "50%", r: "50%", children: [
            e.jsx("stop", { offset: "0", stopColor: "#7cc243", stopOpacity: ".2" }),
            e.jsx("stop", { offset: "1", stopColor: "#7cc243", stopOpacity: "0" })
          ] })
        ] }),
        e.jsx("ellipse", { className: "midGlow", cx: 260, cy: 170, rx: 200, ry: 90, fill: g5 ? "url(#g5GlowG)" : "url(#midGlowG)" }),
        e.jsx("path", { className: "midArcBg", d: uazArc(R, start, start + sweep, cx, cy) }),
        ticks, nums,
        e.jsx("path", { className: "midArcFill", d: uazArc(R, start, start + sweep, cx, cy), pathLength: "1000", strokeDasharray: (frac * 1000).toFixed(1) + " 1000" }),
        e.jsx("circle", { className: "midArcTip", cx: tip[0].toFixed(2), cy: tip[1].toFixed(2), r: frac > 0.004 ? 5.5 : 0 })
      ] }),
      e.jsxs("div", { className: "midSpeed", children: [e.jsx("b", { children: Math.round(Math.max(0, T.c)) }), e.jsx("span", { children: "км/ч" })] })
    ] }),
    e.jsxs("div", { className: "midFoot", children: [
      e.jsxs("div", { className: "midOdo", children: [e.jsx("span", { children: "ПРОБЕГ" }), e.jsxs("b", { children: [T.odoText, " ", e.jsx("i", { children: "км" })] })] }),
      e.jsxs("div", { className: "midFuel" + (T.fuelLow ? " low" : ""), children: [
        e.jsx("span", { children: "ТОПЛИВО" }),
        e.jsx("b", { children: T.hasFuel ? Math.round(T.fuel) + "%" : "—" }),
        e.jsx("div", { className: "midFuelBar", children: e.jsx("i", { style: { width: pct + "%" } }) })
      ] })
    ] })
  ] });
}

/* ------------------------------------------------------------------ */
/*  stock GreenTech speedometer (standard mode)                       */
/* ------------------------------------------------------------------ */
function uazStockPanel(st) {
  const { c, d, p, h, v, b, g, y, j, N, x } = st;
  return e.jsxs("div", { className: x ? "speedo speedoLeaving" : "speedo", children: [
    e.jsxs("div", { className: "speedoGauge", children: [
      e.jsxs("svg", { viewBox: "0 0 400 276", children: [
        e.jsx("path", { className: "speedoRim", d: l3(Ka, y) }),
        e.jsx("path", { className: "speedoFill", d: l3(Ka, y), pathLength: "1000", strokeDasharray: `${j * 1e3} 1000` }),
        o3[y].map((k, w) => {
          const L = jc / r3, M = w % L === 0 ? "major" : w % (L / 2) === 0 ? "medium" : "minor", [a, bb] = sr(k, Ka - 5, y), [cc, dd] = sr(k, Ka - GG[M], y);
          return e.jsx("line", { className: "speedoTick " + M, x1: a, y1: bb, x2: cc, y2: dd }, k);
        }),
        o3[y].filter((k, w) => w % (jc / r3) === 0).map((k) => {
          const [w, L] = sr(k, WG, y);
          return e.jsx("text", { className: "speedoLabel", x: w, y: L, children: k }, k);
        })
      ] }),
      e.jsxs("div", { className: "speedoRead", children: [
        e.jsx("b", { children: Math.round(c) }),
        e.jsxs("div", { className: "speedoUnits", children: [
          e.jsx(Si, { name: "turn", lit: N.turnLeft, flip: !0 }),
          e.jsx("span", { children: "КМ/Ч" }),
          e.jsx(Si, { name: "turn", lit: N.turnRight })
        ] })
      ] })
    ] }),
    e.jsxs("div", { className: "speedoLamps", children: [
      d >= 0 && e.jsxs("div", { className: "speedoFuel" + (d < 10 ? " low" : ""), children: [
        e.jsxs("span", { children: [Math.round(d), "%"] }),
        e.jsx("svg", { viewBox: "0 0 24 24", strokeWidth: "1.8", children: h ? e.jsxs(e.Fragment, { children: [
          e.jsx("path", { d: "M8 3v4M16 3v4" }),
          e.jsx("path", { d: "M5.4 7h13.2v5.4a6.6 6.6 0 0 1-6.6 6.6 6.6 6.6 0 0 1-6.6-6.6z" }),
          e.jsx("path", { d: "M12 19v3" })
        ] }) : e.jsxs(e.Fragment, { children: [
          e.jsx("path", { d: "M4.4 20.6V5.4a2.4 2.4 0 0 1 2.4-2.4h4.4a2.4 2.4 0 0 1 2.4 2.4v15.2" }),
          e.jsx("path", { d: "M3 20.6h12.6M7 6.6h4.6v3.8H7z" }),
          e.jsx("path", { d: "M13.6 8.6h3.2a1.8 1.8 0 0 1 1.8 1.8v6a1.6 1.6 0 0 0 3.2 0V8.4l-3-3" })
        ] }) })
      ] }),
      e.jsx(Si, { name: "light", lit: N.light }),
      e.jsx(Si, { name: "tlight", lit: N.tlight }),
      !v && e.jsx(Si, { name: "belt", lit: N.belt }),
      !v && e.jsx(Si, { name: "engine", lit: N.engine })
    ] }),
    v && e.jsx(DG, { at: b }),
    g && e.jsxs("svg", { className: "speedoGate " + st.f, viewBox: g.box, children: [
      e.jsx("path", { className: "speedoGateCase", d: g.path }),
      e.jsx("path", { className: "speedoGatePath", d: g.path }),
      g.cells.map(([k, w, L]) => e.jsxs("g", { className: k === b ? "on " + OG(k) : void 0, children: [
        e.jsx("circle", { cx: w, cy: L, r: zG }),
        e.jsx("text", { x: w, y: L, children: k })
      ] }, k))
    ] }),
    e.jsx("div", { className: "speedoFoot", children: e.jsxs("div", { className: "speedoOdo", children: [p.toLocaleString("ru-RU"), " ", e.jsx("span", { children: "КМ" })] }) })
  ] });
}

/* ------------------------------------------------------------------ */
/*  HUD-style speedometers: Windows 95 / Минимализм / Лесопромхоз       */
/* ------------------------------------------------------------------ */
const uazSpLensFuel = (key) => e.jsxs("svg", { className: "speedoLamp", viewBox: "0 0 24 24", strokeWidth: "1.8", children: [
  e.jsx("path", { d: "M4.4 20.6V5.4a2.4 2.4 0 0 1 2.4-2.4h4.4a2.4 2.4 0 0 1 2.4 2.4v15.2" }),
  e.jsx("path", { d: "M3 20.6h12.6M7 6.6h4.6v3.8H7z" }),
  e.jsx("path", { d: "M13.6 8.6h3.2a1.8 1.8 0 0 1 1.8 1.8v6a1.6 1.6 0 0 0 3.2 0V8.4l-3-3" })
] }, key);
function uazW95Speedo({ T, N }) {
  const pct = T.hasFuel ? Math.round(Math.max(0, Math.min(100, T.fuel))) : 0;
  const speed = Math.round(Math.max(0, T.c));
  const gear = T.g ? (T.f === "manual" ? "МКПП" : T.f === "automatic" ? "АКПП" : "ПОЕЗД") + " " + (T.b || "") : "—";
  const lamp = (on, cls, name, flip, key) => e.jsx("span", { className: "w95sLamp w95sLamp--" + cls + (on ? " on" : ""), children: e.jsx(Si, { name, lit: on, flip }) }, key);
  return e.jsxs("div", { className: "uazW95", children: [
    e.jsxs("div", { className: "w95sWin", children: [
      e.jsxs("div", { className: "w95Title", children: [
        e.jsx("span", { className: "w95sIcon" }),
        e.jsx("b", { children: "Спидометр — LPH EDITION" }),
        e.jsxs("div", { className: "w95Btns", children: [e.jsx("i", { children: "_" }), e.jsx("i", { children: "□" }), e.jsx("i", { children: "×" })] })
      ] }),
      e.jsxs("div", { className: "w95sBody", children: [
        e.jsxs("div", { className: "w95sTop", children: [
          e.jsx("span", { className: "w95sLabel", children: "Скорость:" }),
          e.jsxs("div", { className: "w95sField w95sSpeed", children: [e.jsx("b", { children: speed }), e.jsx("i", { children: "км/ч" })] })
        ] }),
        e.jsxs("div", { className: "w95sRow", children: [
          e.jsx("span", { className: "w95sLabel", children: "Топливо:" }),
          e.jsx("div", { className: "w95sField w95sBarField", children: e.jsx("i", { style: { width: pct + "%" } }) }),
          e.jsx("b", { className: "w95sVal", children: T.hasFuel ? Math.round(T.fuel) + "%" : "—" })
        ] }),
        e.jsxs("div", { className: "w95sRow", children: [
          e.jsx("span", { className: "w95sLabel", children: "Пробег:" }),
          e.jsx("div", { className: "w95sField w95sOdo", children: T.odoText + " км" })
        ] }),
        e.jsxs("div", { className: "w95sLamps", children: [
          lamp(N.turnLeft, "green", "turn", true, "l1"), lamp(N.turnRight, "green", "turn", null, "l2"), lamp(N.light, "green", "light", null, "l3"), lamp(N.belt, "green", "belt", null, "l4"), lamp(N.engine, "amber", "engine", null, "l5"),
          e.jsx("span", { className: "w95sLamp w95sLamp--red" + (T.fuelLow ? " on" : ""), children: uazSpLensFuel("lf") })
        ] })
      ] }),
      e.jsxs("div", { className: "w95sStatus", children: [
        e.jsxs("span", { children: ["Передача: ", gear] }),
        e.jsx("span", { children: T.v ? "Поезд" : "LPH EDITION" }),
        e.jsx("i", { className: "w95Grip" })
      ] })
    ] })
  ] });
}

function uazMinSpeedo({ T, N }) {
  const speed = Math.round(Math.max(0, T.c));
  const frac = uazClamp01(T.speed / 240);
  const pct = T.hasFuel ? Math.round(Math.max(0, Math.min(100, T.fuel))) : 0;
  const lamps = [];
  if (N.turnLeft) lamps.push(e.jsx("span", { className: "minsLamp", children: e.jsx(Si, { name: "turn", lit: true, flip: true }) }, "tl"));
  if (N.turnRight) lamps.push(e.jsx("span", { className: "minsLamp", children: e.jsx(Si, { name: "turn", lit: true }) }, "tr"));
  if (N.light) lamps.push(e.jsx("span", { className: "minsLamp", children: e.jsx(Si, { name: "light", lit: true }) }, "li"));
  if (N.belt) lamps.push(e.jsx("span", { className: "minsLamp", children: e.jsx(Si, { name: "belt", lit: true }) }, "be"));
  if (N.engine) lamps.push(e.jsx("span", { className: "minsLamp minsLamp--amber", children: e.jsx(Si, { name: "engine", lit: true }) }, "en"));
  return e.jsxs("div", { className: "uazMin", children: [
    e.jsxs("div", { className: "minsSpeed", children: [e.jsx("b", { children: speed }), e.jsx("span", { children: "км/ч" })] }),
    e.jsx("div", { className: "minsBar", children: e.jsx("i", { style: { width: (frac * 100).toFixed(1) + "%" } }) }),
    e.jsxs("div", { className: "minsMeta", children: [
      e.jsxs("span", { children: [T.odoText, " км"] }),
      T.hasFuel && e.jsxs("span", { children: ["бак ", pct, "%"] }),
      T.g && e.jsx("span", { children: (T.f === "manual" ? "МКПП " : T.f === "automatic" ? "АКПП " : "ПОЕЗД ") + (T.b || "") })
    ] }),
    lamps.length > 0 && e.jsx("div", { className: "minsLamps", children: lamps })
  ] });
}

function uazLesSpeedo({ T, N }) {
  const pct = T.hasFuel ? Math.round(Math.max(0, Math.min(100, T.fuel))) : 0;
  const speed = Math.round(Math.max(0, T.c));
  const gear = T.g ? (T.f === "manual" ? "МКПП " : T.f === "automatic" ? "АКПП " : "ПОЕЗД ") + (T.b || "") : "";
  return e.jsxs("div", { className: "uazLes", children: [
    e.jsxs("div", { className: "lesCard lesCard--sp", children: [
      e.jsx("div", { className: "lesTop", children: "★ Точный спидометр ★" }),
      e.jsxs("div", { className: "lesSpBody", children: [
        e.jsxs("div", { className: "lesSpHead", children: [
          e.jsx("span", { children: "СКОРОСТЬ" }),
          e.jsxs("b", { children: [speed, e.jsx("i", { children: "км/ч" })] })
        ] }),
        e.jsxs("div", { className: "lesSpRow", children: [
          e.jsx("span", { children: "БЕНЗИН" }),
          e.jsx("div", { className: "lesSpTrack", children: e.jsx("i", { style: { width: pct + "%" } }) }),
          e.jsx("b", { children: T.hasFuel ? Math.round(T.fuel) + "%" : "—" })
        ] }),
        e.jsxs("div", { className: "lesSpRow lesSpRow--meta", children: [
          e.jsx("span", { children: "ПРОБЕГ" }),
          e.jsxs("b", { className: "lesSpOdo", children: [T.odoText, " км"] }),
          e.jsx("em", { children: gear })
        ] }),
        e.jsxs("div", { className: "lesSpLamps", children: [
          e.jsx("span", { className: "lesSpLamp" + (N.turnLeft ? " on" : ""), children: e.jsx(Si, { name: "turn", lit: N.turnLeft, flip: true }) }),
          e.jsx("span", { className: "lesSpLamp" + (N.turnRight ? " on" : ""), children: e.jsx(Si, { name: "turn", lit: N.turnRight }) }),
          e.jsx("span", { className: "lesSpLamp" + (N.light ? " on" : ""), children: e.jsx(Si, { name: "light", lit: N.light }) }),
          e.jsx("span", { className: "lesSpLamp" + (N.belt ? " on" : ""), children: e.jsx(Si, { name: "belt", lit: N.belt }) }),
          e.jsx("span", { className: "lesSpLamp lesSpLamp--amber" + (N.engine ? " on" : ""), children: e.jsx(Si, { name: "engine", lit: N.engine }) }),
          e.jsx("span", { className: "lesSpLamp lesSpLamp--red" + (T.fuelLow ? " on" : ""), children: uazSpLensFuel("lf") })
        ] })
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

/* ------------------------------------------------------------------ */
/*  KG: speedometer dispatcher                                        */
/* ------------------------------------------------------------------ */
function KG() {
  const s = dt("speedo.show", "0");
  const t = dt("speedo.state", "");
  const [n, i] = r.useState({});
  const a = ai();
  const store = uazUseStore();
  const uazHudPrefNow = uazHudUse().pref;
  S("speedo.flag", (k, w) => {
    const key = String(k);
    const on = w === !0 || w === "1" || w === 1;
    i((prev) => (prev[key] === on ? prev : { ...prev, [key]: on }));
  });
  S("speedo.show", (p) => {
    uazOnSpeedoShow(p === "1" || p === 1 || p === !0);
  });
  S("radial.show", (h, p) => {
    if (!(h === "1" || h === 1)) return;
    const q = Je(p, {});
    if (!q || typeof q !== "object") return;
    const vid = Number(q.vehicle), mid = Number(q.modelId);
    if (vid >= 0 && mid > 0) {
      uazLearn(vid, mid);
      if (Number(q.seat) >= 0) uazSetActive(vid, mid);
    }
  });
  S("cartrunk.show", (id, model) => { uazLearn(id, model); });
  S("shino.show", (id, model) => { uazLearn(id, model); });
  S("sto.show", (id, model) => { uazLearn(id, model); });

  const l = String(t ?? "").split(",");
  const c = Number(l[0]) || 0;
  const o = Number(l[1]) || 0;
  const m = Number(l[2]) || 0;
  const d = Number(l[5]);
  const p = Number(l[6]) || 0;
  const h = l[7] === "1";
  const u = l[8] === "1";
  const [f, b] = String(l[9] ?? "").split(":");
  const g = HG[f];
  const v = f === "train";
  const { mounted: C, leaving: x } = M1(String(s) === "1", ZG);
  if (!C || a) return null;

  const N = {
    light: o >= 1,
    tlight: o === 2,
    belt: !v && n.belt === !0,
    engine: !v && n.engine === !0,
    turnLeft: (m === 1 || m === 3) && u,
    turnRight: (m === 2 || m === 3) && u
  };

  /* variant resolution: 0 = под стиль HUD, 1 = по классам, 2 = стандартный */
  let variant;
  if (store.pref === 2) variant = "stock";
  else if (store.pref === 1) {
    if (v) variant = "trk";
    else {
      const cls = store.model > 0 ? uazClassOf(store.model) : "";
      variant = cls === "low" || cls === "uaz" ? "cls" : cls === "gazelle" ? "gaz" : cls === "truck" ? "trk" : cls === "mid" ? "mid" : "stock";
    }
  } else {
    variant = ["stock", "hsa", "h4", "g5", "ussr", "w95", "min", "les"][uazHudPrefNow] || "stock";
  }

  const odo = String(Math.max(0, Math.floor(Math.abs(p))) % 1e6).padStart(6, "0");
  const odoText = Math.round(Math.max(0, p)).toLocaleString("ru-RU").replace(/\s/g, " ");

  if (variant === "stock") {
    const y = v ? o1 : c1;
    const j = Math.min(y, Math.max(0, c)) / y;
    return uazStockPanel({ c, o, m, d, p, h, u, f, b, g, v, j, y, N, x });
  }

  const UAZ_GEOMS = { cls: { max: 180, start: -125, sweep: 250 }, gaz: { max: 160, start: -125, sweep: 250 }, ussr: { max: 180, start: -125, sweep: 250 }, trk: { max: 120, start: -130, sweep: 260 }, hsa: { max: 240, start: -125, sweep: 250 }, h4: { max: 240, start: -125, sweep: 250 }, mid: { max: 240, start: -125, sweep: 250 }, g5: { max: 240, start: -125, sweep: 250 } };
  const geom = UAZ_GEOMS[variant] || { max: 120, start: -135, sweep: 270 };
  const mainAngle = geom.start + geom.sweep * (Math.max(0, Math.min(geom.max, c)) / geom.max);
  const T = {
    c, odo, odoText, hasFuel: d >= 0, fuel: d, fuelLow: d >= 0 && d < 10, f, b, g, v,
    speed: Math.max(0, c),
    nBlade: uazPoints(uazSpin(uazNeedle, mainAngle, 210, 210)),
    nShadow: uazPoints(uazSpin(uazNeedle, mainAngle, 210, 210, 2, 3)),
    nGlint: uazLine(uazSpin([[0, -154]], mainAngle, 210, 210)[0], uazSpin([[1.6, -18]], mainAngle, 210, 210)[0])
  };
  const fuelAngle = -55 + (d >= 0 ? uazClamp01(d / 100) : 0) * 110;
  T.fBlade = uazPoints(uazSpin(uazFuelNeedle, fuelAngle, 60, 78));
  T.fShadow = uazPoints(uazSpin(uazFuelNeedle, fuelAngle, 60, 78, 1.4, 2));

  const panel = variant === "mid" || variant === "g5" ? e.jsx(uazMidPanel, { T, N, g5: variant === "g5" }) : variant === "w95" ? e.jsx(uazW95Speedo, { T, N }) : variant === "min" ? e.jsx(uazMinSpeedo, { T, N }) : variant === "les" ? e.jsx(uazLesSpeedo, { T, N }) : e.jsx(uazRoundPanel, { v: variant, T, N });
  const wrap = x ? "speedo uazRoot speedoLeaving" : "speedo uazRoot";
  return e.jsxs("div", { className: wrap, children: [
    panel,
    v && e.jsx(DG, { at: b }),
    g && e.jsxs("svg", {
      className: "speedoGate " + f, viewBox: g.box,
      children: [
        e.jsx("path", { className: "speedoGateCase", d: g.path }),
        e.jsx("path", { className: "speedoGatePath", d: g.path }),
        g.cells.map(([k, w, L]) => e.jsxs("g", {
          className: k === b ? "on " + OG(k) : void 0,
          children: [
            e.jsx("circle", { cx: w, cy: L, r: zG }),
            e.jsx("text", { x: w, y: L, children: k })
          ]
        }, k))
      ]
    })
  ] });
}
