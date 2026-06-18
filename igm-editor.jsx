import { useState, useRef, useCallback, useEffect, useMemo } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const EMPTY_ICON = () => Array(16).fill(null).map(() => Array(16).fill(""));

const PALETTE = [
  "#000000","#1a1a2e","#16213e","#533483","#ffffff","#e0e0e0",
  "#aaaaaa","#555555","#ff2244","#ff6622","#ffaa00","#ffee00",
  "#00cc44","#00ddaa","#00ccff","#0088ff","#4444ff","#aa00ff",
  "#ff44aa","#884400","#553300","#336600","#005566","#224488",
  "#ff8888","#88ff88","#8888ff","#ffcc88","#88ccff","#cc88ff",
];

const SECTION_TYPES = ["Resources","Clickables","Buildings","Upgrades","Achievements"];
const SECTION_ICON = { Resources:"💎", Clickables:"👆", Buildings:"🏗", Upgrades:"⬆️", Achievements:"🏆" };

const ELEMENT_FIELDS = {
  Resources: [
    { key:"name", label:"Name", type:"text", w:130 },
    { key:"description", label:"Description", type:"text", w:200 },
    { key:"startsAt", label:"Starts At", type:"text", w:75, ph:"0" },
    { key:"showDigits", label:"Digits", type:"text", w:50, ph:"0" },
    { key:"displayedAs", label:"Display Format", type:"text", w:140, ph:"%a %r" },
    { key:"visible", label:"Vis.", type:"checkbox", w:38 },
    { key:"icon", label:"Icon", type:"icon", w:120 },
  ],
  Clickables: [
    { key:"name", label:"Name", type:"text", w:130 },
    { key:"description", label:"Description", type:"text", w:190 },
    { key:"visible", label:"Vis.", type:"checkbox", w:38 },
    { key:"givesOnClick", label:"Gives on Click", type:"cost", w:155 },
    { key:"takesOnClick", label:"Takes on Click", type:"cost", w:155 },
    { key:"says", label:"Says", type:"text", w:150 },
    { key:"unlocks", label:"Unlocks", type:"identifier", w:120 },
    { key:"requires", label:"Requires", type:"cost", w:155 },
    { key:"icon", label:"Icon", type:"icon", w:120 },
  ],
  Buildings: [
    { key:"name", label:"Name", type:"text", w:130 },
    { key:"description", label:"Description", type:"text", w:190 },
    { key:"costs", label:"Cost", type:"cost", w:155 },
    { key:"gives", label:"Gives/sec", type:"cost", w:155 },
    { key:"takes", label:"Takes/sec", type:"cost", w:155 },
    { key:"visible", label:"Vis.", type:"checkbox", w:38 },
    { key:"unlockAt", label:"Unlock At", type:"cost", w:155 },
    { key:"unlocks", label:"Unlocks", type:"identifier", w:120 },
    { key:"priceIncrease", label:"Price%", type:"text", w:58, ph:"110" },
    { key:"icon", label:"Icon", type:"icon", w:120 },
  ],
  Upgrades: [
    { key:"name", label:"Name", type:"text", w:130 },
    { key:"description", label:"Description", type:"text", w:190 },
    { key:"costs", label:"Cost", type:"cost", w:155 },
    { key:"multipliesEfficiency", label:"Mult. Efficiency", type:"efficiency", w:185 },
    { key:"multipliesIncome", label:"Mult. Income", type:"cost", w:155 },
    { key:"visible", label:"Vis.", type:"checkbox", w:38 },
    { key:"requires", label:"Requires", type:"identifier", w:120 },
    { key:"unlockAt", label:"Unlock At", type:"cost", w:155 },
    { key:"unlocks", label:"Unlocks", type:"identifier", w:120 },
    { key:"icon", label:"Icon", type:"icon", w:120 },
  ],
  Achievements: [
    { key:"name", label:"Name", type:"text", w:140 },
    { key:"description", label:"Description", type:"text", w:200 },
    { key:"unlockAt", label:"Unlock At", type:"cost", w:155 },
    { key:"unlocksWith", label:"Unlocks With", type:"identifier", w:130 },
    { key:"visible", label:"Vis.", type:"checkbox", w:38 },
    { key:"icon", label:"Icon", type:"icon", w:120 },
  ],
};

// ─── COST HELPERS ─────────────────────────────────────────────────────────────

function parseCostString(str) {
  if (!str || !str.trim()) return [];
  return str.split(",").map(s => s.trim()).filter(Boolean).map(s => {
    const m = s.match(/^([\d.]+)\s+(.+)$/);
    return m ? { amt: m[1], res: m[2].trim() } : { amt: "", res: s };
  });
}

function costArrayToString(arr) {
  return arr.filter(c => c.amt || c.res).map(c => (c.amt + " " + c.res).trim()).join(", ");
}

// ─── DEMO PROJECT ─────────────────────────────────────────────────────────────

function makeCookieIcon() {
  const p = EMPTY_ICON();
  const br = "#884400", li = "#ffcc88", ch = "#000000";
  [[3,5],[3,6],[3,7],[3,8],[3,9],[3,10],[4,3],[4,4],[4,11],[4,12],
   [5,2],[5,13],[6,2],[6,13],[7,1],[7,14],[8,1],[8,14],[9,1],[9,14],
   [10,2],[10,13],[11,2],[11,13],[12,3],[12,4],[12,11],[12,12],
   [13,5],[13,6],[13,7],[13,8],[13,9],[13,10]].forEach(([r,c]) => { p[r][c] = br; });
  [[4,5],[4,6],[4,7],[4,8],[4,9],[4,10],
   [5,3],[5,4],[5,5],[5,6],[5,7],[5,8],[5,9],[5,10],[5,11],[5,12],
   [6,3],[6,4],[6,5],[6,6],[6,7],[6,8],[6,9],[6,10],[6,11],[6,12],
   [7,2],[7,3],[7,4],[7,5],[7,6],[7,7],[7,8],[7,9],[7,10],[7,11],[7,12],[7,13],
   [8,2],[8,3],[8,4],[8,5],[8,6],[8,7],[8,8],[8,9],[8,10],[8,11],[8,12],[8,13],
   [9,2],[9,3],[9,4],[9,5],[9,6],[9,7],[9,8],[9,9],[9,10],[9,11],[9,12],[9,13],
   [10,3],[10,4],[10,5],[10,6],[10,7],[10,8],[10,9],[10,10],[10,11],[10,12],
   [11,3],[11,4],[11,5],[11,6],[11,7],[11,8],[11,9],[11,10],[11,11],[11,12],
   [12,5],[12,6],[12,7],[12,8],[12,9],[12,10]].forEach(([r,c]) => { p[r][c] = li; });
  [[5,6],[5,10],[7,4],[7,12],[8,7],[9,5],[9,11],[10,8],[11,6],[11,10]].forEach(([r,c]) => { p[r][c] = ch; });
  return p;
}

function makeMilkIcon() {
  const p = EMPTY_ICON();
  const gl = "#cfe8ff", mk = "#ffffff", hi = "#eef4ff", rm = "#aaccee";
  [[2,5],[2,6],[2,7],[2,8],[2,9],[2,10],[3,4],[3,11],[4,4],[4,11],[5,5],[5,10],[6,5],[6,10],[7,5],[7,10],[8,5],[8,10],[9,6],[9,9],[10,6],[10,9],[11,6],[11,9],[12,6],[12,9],[13,6],[13,7],[13,8],[13,9],[14,6],[14,7],[14,8],[14,9]].forEach(([r,c]) => { p[r][c] = gl; });
  [[5,6],[5,9],[6,6],[6,7],[6,8],[6,9],[7,6],[7,7],[7,8],[7,9],[8,6],[8,7],[8,8],[8,9],[9,7],[9,8],[10,7],[10,8],[11,7],[11,8],[12,7],[12,8]].forEach(([r,c]) => { p[r][c] = mk; });
  [[5,7],[5,8]].forEach(([r,c]) => { p[r][c] = hi; });
  [[2,4],[2,11]].forEach(([r,c]) => { p[r][c] = rm; });
  return p;
}

function makeGrandmaIcon() {
  const p = EMPTY_ICON();
  const x0 = "#cccccc";
  const x1 = "#ffcc99";
  const x2 = "#444444";
  const x3 = "#222222";
  const x4 = "#cc6666";
  const x5 = "#cc66aa";
  [[1,7],[1,8],[2,6],[2,7],[2,8],[2,9],[3,5],[3,6],[3,7],[3,8],[3,9],[3,10],[4,4],[4,5],[4,10],[4,11],[5,4],[5,11],[6,4],[6,11]].forEach(([r,c]) => { p[r][c] = x0; });
  [[4,6],[4,7],[4,8],[4,9],[5,5],[5,6],[5,7],[5,8],[5,9],[5,10],[6,7],[6,8],[7,6],[7,7],[7,8],[7,9],[8,5],[8,6],[8,9],[8,10],[9,6],[9,7],[9,8],[9,9]].forEach(([r,c]) => { p[r][c] = x1; });
  [[6,5],[6,10],[7,5],[7,10]].forEach(([r,c]) => { p[r][c] = x2; });
  [[6,6],[6,9]].forEach(([r,c]) => { p[r][c] = x3; });
  [[8,7],[8,8]].forEach(([r,c]) => { p[r][c] = x4; });
  [[10,5],[10,6],[10,7],[10,8],[10,9],[10,10],[11,4],[11,5],[11,6],[11,7],[11,8],[11,9],[11,10],[11,11],[12,4],[12,5],[12,6],[12,7],[12,8],[12,9],[12,10],[12,11],[13,4],[13,5],[13,6],[13,7],[13,8],[13,9],[13,10],[13,11]].forEach(([r,c]) => { p[r][c] = x5; });
  return p;
}

function makeFarmIcon() {
  const p = EMPTY_ICON();
  const x0 = "#ffdd44";
  const x1 = "#44aa44";
  const x2 = "#66cc55";
  const x3 = "#8b5a2b";
  const x4 = "#6b4a1b";
  [[1,11],[1,12],[2,11],[2,12],[3,10],[3,11],[3,12],[3,13]].forEach(([r,c]) => { p[r][c] = x0; });
  [[7,2],[7,5],[7,8],[7,11],[7,13],[8,2],[8,5],[8,8],[8,11],[8,13],[9,2],[9,5],[9,8],[9,11],[9,13]].forEach(([r,c]) => { p[r][c] = x1; });
  [[8,1],[8,3],[8,4],[8,6],[8,7],[8,9],[8,10],[8,12],[8,14]].forEach(([r,c]) => { p[r][c] = x2; });
  [[10,2],[10,3],[10,4],[10,5],[10,6],[10,7],[10,8],[10,9],[10,10],[10,11],[10,12],[10,13],[11,2],[11,4],[11,5],[11,7],[11,8],[11,10],[11,11],[11,13],[12,2],[12,3],[12,4],[12,5],[12,6],[12,7],[12,8],[12,9],[12,10],[12,11],[12,12],[12,13],[13,2],[13,3],[13,4],[13,5],[13,6],[13,7],[13,8],[13,9],[13,10],[13,11],[13,12],[13,13]].forEach(([r,c]) => { p[r][c] = x3; });
  [[11,3],[11,6],[11,9],[11,12]].forEach(([r,c]) => { p[r][c] = x4; });
  return p;
}

function makeFactoryIcon() {
  const p = EMPTY_ICON();
  const x0 = "#cccccc";
  const x1 = "#555566";
  const x2 = "#888899";
  const x3 = "#ffdd66";
  const x4 = "#333344";
  [[1,4],[1,5],[2,3],[2,4]].forEach(([r,c]) => { p[r][c] = x0; });
  [[3,4],[3,5],[4,4],[4,5],[5,3],[5,4],[5,5],[5,6],[5,7],[5,8],[5,9],[5,10],[5,11],[5,12],[13,3],[13,4],[13,5],[13,6],[13,7],[13,8],[13,9],[13,10],[13,11],[13,12]].forEach(([r,c]) => { p[r][c] = x1; });
  [[6,3],[6,4],[6,5],[6,6],[6,7],[6,8],[6,9],[6,10],[6,11],[6,12],[7,3],[7,6],[7,7],[7,10],[7,11],[7,12],[8,3],[8,4],[8,5],[8,6],[8,7],[8,8],[8,9],[8,10],[8,11],[8,12],[9,3],[9,6],[9,7],[9,10],[9,11],[9,12],[10,3],[10,4],[10,5],[10,8],[10,9],[10,10],[10,11],[10,12],[11,3],[11,4],[11,5],[11,8],[11,9],[11,10],[11,11],[11,12],[12,3],[12,4],[12,5],[12,8],[12,9],[12,10],[12,11],[12,12]].forEach(([r,c]) => { p[r][c] = x2; });
  [[7,4],[7,5],[7,8],[7,9],[9,4],[9,5],[9,8],[9,9]].forEach(([r,c]) => { p[r][c] = x3; });
  [[10,6],[10,7],[11,6],[11,7],[12,6],[12,7]].forEach(([r,c]) => { p[r][c] = x4; });
  return p;
}

function makeOvensIcon() {
  const p = EMPTY_ICON();
  const x0 = "#44ff44";
  const x1 = "#777777";
  const x2 = "#444444";
  const x3 = "#ff6622";
  const x4 = "#ffdd44";
  [[1,7],[2,7],[3,6],[3,7],[3,8],[4,5],[4,6],[4,7],[4,8],[4,9],[5,7]].forEach(([r,c]) => { p[r][c] = x0; });
  [[6,3],[6,4],[6,5],[6,6],[6,7],[6,8],[6,9],[6,10],[7,3],[7,5],[7,6],[7,7],[7,8],[7,10],[8,3],[8,4],[8,9],[8,10],[9,3],[9,4],[9,9],[9,10],[10,3],[10,4],[10,9],[10,10],[11,3],[11,4],[11,9],[11,10],[12,3],[12,4],[12,5],[12,6],[12,7],[12,8],[12,9],[12,10],[13,3],[13,4],[13,5],[13,6],[13,7],[13,8],[13,9],[13,10]].forEach(([r,c]) => { p[r][c] = x1; });
  [[7,4],[7,9],[8,5],[8,6],[8,7],[8,8],[9,5],[9,8],[10,5],[10,8],[11,5],[11,8]].forEach(([r,c]) => { p[r][c] = x2; });
  [[9,6],[9,7],[10,7],[11,6]].forEach(([r,c]) => { p[r][c] = x3; });
  [[10,6],[11,7]].forEach(([r,c]) => { p[r][c] = x4; });
  return p;
}

function makeMilkBoxIcon() {
  const p = EMPTY_ICON();
  const x0 = "#dde8f0";
  const x1 = "#aaccdd";
  const x2 = "#ffffff";
  const x3 = "#4488cc";
  [[3,7],[3,8],[4,6],[4,7],[4,8],[4,9]].forEach(([r,c]) => { p[r][c] = x0; });
  [[5,5],[5,10],[6,5],[6,10],[7,5],[7,10],[10,5],[10,10],[11,5],[11,10],[12,5],[12,10],[13,5],[13,6],[13,7],[13,8],[13,9],[13,10]].forEach(([r,c]) => { p[r][c] = x1; });
  [[5,6],[5,7],[5,8],[5,9],[6,6],[6,7],[6,8],[6,9],[7,6],[7,7],[7,8],[7,9],[8,7],[8,8],[9,7],[9,8],[10,6],[10,7],[10,8],[10,9],[11,6],[11,7],[11,8],[11,9],[12,6],[12,7],[12,8],[12,9]].forEach(([r,c]) => { p[r][c] = x2; });
  [[8,5],[8,6],[8,9],[8,10],[9,5],[9,6],[9,9],[9,10]].forEach(([r,c]) => { p[r][c] = x3; });
  return p;
}

function makeMonsterIcon() {
  const p = EMPTY_ICON();
  const x0 = "#ffffff";
  const x1 = "#3399ee";
  const x2 = "#000000";
  const x3 = "#222222";
  const x4 = "#ffaa44";
  [[2,5],[2,10],[3,5],[3,9],[4,5],[4,9]].forEach(([r,c]) => { p[r][c] = x0; });
  [[2,6],[2,7],[2,8],[2,9],[3,4],[3,7],[3,8],[3,11],[4,3],[4,4],[4,7],[4,8],[4,11],[4,12],[4,13],[5,3],[5,4],[5,5],[5,6],[5,7],[5,8],[5,9],[5,10],[5,11],[5,12],[5,13],[6,3],[6,4],[6,5],[6,6],[6,7],[6,8],[6,9],[6,10],[6,11],[6,12],[6,13],[7,3],[7,4],[7,11],[7,12],[7,13],[8,3],[8,4],[8,11],[8,12],[8,13],[9,3],[9,4],[9,11],[9,12],[9,13],[10,4],[10,11],[10,12],[11,5],[11,6],[11,9],[11,10]].forEach(([r,c]) => { p[r][c] = x1; });
  [[3,6],[3,10],[4,6],[4,10]].forEach(([r,c]) => { p[r][c] = x2; });
  [[7,5],[7,6],[7,7],[7,8],[7,9],[7,10],[8,5],[8,7],[8,8],[8,10],[9,5],[9,6],[9,7],[9,9],[9,10],[10,5],[10,6],[10,7],[10,8],[10,9],[10,10]].forEach(([r,c]) => { p[r][c] = x3; });
  [[8,6],[8,9],[9,8]].forEach(([r,c]) => { p[r][c] = x4; });
  return p;
}

function demoProject() {
  return {
    id: "demo",
    meta: { name:"Cookie Kingdom", author:"Demo", version:"1.0", created: new Date().toLocaleDateString() },
    settings: { priceIncrease:"115", sellingRefund:"50", background:"#0d0f14", textColor:"#e8e8e8" },
    sections: {
      Resources: [
        { _id:"r1", identifier:"cookies", name:"Cookies", description:"Sweet, delicious cookies.", startsAt:"0", showDigits:"0", displayedAs:"%a cookie%s", visible:true, icon:"cookie" },
        { _id:"r2", identifier:"milk", name:"Milk", description:"Goes great with cookies.", startsAt:"0", showDigits:"1", displayedAs:"%a glass%s of milk", visible:false, icon:"milk" },
      ],
      Clickables: [
        { _id:"c1", identifier:"BigCookie", name:"Big Cookie", description:"Click to bake cookies!", visible:true, givesOnClick:"1 cookies", takesOnClick:"", says:"Mmm, cookies!", unlocks:"", requires:"", icon:"cookie" },
      ],
      Buildings: [
        { _id:"b1", identifier:"Grandma", name:"Grandma", description:"A nice old grandma who bakes cookies.", costs:"15 cookies", gives:"0.1 cookies", takes:"", visible:true, unlockAt:"", unlocks:"", priceIncrease:"", icon:"grandma" },
        { _id:"b2", identifier:"Farm", name:"Cookie Farm", description:"Grows cookie plants.", costs:"100 cookies", gives:"0.5 cookies", takes:"", visible:false, unlockAt:"10 cookies", unlocks:"", priceIncrease:"", icon:"farm" },
        { _id:"b3", identifier:"Factory", name:"Cookie Factory", description:"Mass production.", costs:"500 cookies", gives:"3 cookies", takes:"", visible:false, unlockAt:"50 cookies", unlocks:"MilkUnlock", priceIncrease:"", icon:"factory" },
      ],
      Upgrades: [
        { _id:"u1", identifier:"BetterOvens", name:"Better Ovens", description:"Doubles grandma production.", costs:"100 cookies", multipliesEfficiency:"Grandma by 200%", multipliesIncome:"", visible:false, requires:"", unlockAt:"10 Grandma", unlocks:"", icon:"ovens" },
        { _id:"u2", identifier:"MilkUnlock", name:"Milk Delivery", description:"Unlocks milk.", costs:"250 cookies", multipliesEfficiency:"", multipliesIncome:"cookies by 110%", visible:false, requires:"", unlockAt:"", unlocks:"milk", icon:"milkbox" },
      ],
      Achievements: [
        { _id:"a1", identifier:"FirstCookie", name:"First Cookie!", description:"Baked your very first cookie.", unlockAt:"1 cookies", unlocksWith:"", visible:true, icon:"cookie" },
        { _id:"a2", identifier:"CookieMonster", name:"Cookie Monster", description:"Amassed 1000 cookies.", unlockAt:"1000 cookies", unlocksWith:"", visible:true, icon:"monster" },
      ],
    },
    icons: { cookie: makeCookieIcon(), milk: makeMilkIcon(), grandma: makeGrandmaIcon(), farm: makeFarmIcon(), factory: makeFactoryIcon(), ovens: makeOvensIcon(), milkbox: makeMilkBoxIcon(), monster: makeMonsterIcon() },
    backgrounds: [],
  };
}

function newProject(name = "New Idle Game") {
  return {
    id: Date.now().toString(),
    meta: { name, author:"", version:"1.0", created: new Date().toLocaleDateString() },
    settings: { priceIncrease:"110", sellingRefund:"50", background:"#0d0f14", textColor:"#e0e0e0" },
    sections: { Resources:[], Clickables:[], Buildings:[], Upgrades:[], Achievements:[] },
    icons: {},
    backgrounds: [],
  };
}

function genId() { return "_" + Math.random().toString(36).slice(2, 8); }

// ─── STORAGE ──────────────────────────────────────────────────────────────────

function loadProjects() {
  try {
    const raw = localStorage.getItem("igm_v4");
    const p = raw ? JSON.parse(raw) : null;
    if (p && Object.keys(p).length) return p;
  } catch (e) {}
  const d = demoProject();
  return { [d.id]: d };
}

function loadActiveId(projects) {
  try {
    const raw = localStorage.getItem("igm_v4");
    const p = raw ? JSON.parse(raw) : null;
    if (p && Object.keys(p).length) return Object.keys(p)[0];
  } catch (e) {}
  return "demo";
}

function saveToStorage(projects) {
  try { localStorage.setItem("igm_v4", JSON.stringify(projects)); } catch (e) {}
}

// ─── IGM EXPORT ───────────────────────────────────────────────────────────────

function exportToIGM(project) {
  const { meta, settings, sections } = project;
  const L = [];
  L.push("Let's make a game!");
  L.push(meta.name || "My Game");
  if (meta.author) L.push("by " + meta.author);
  if (meta.version) L.push("version " + meta.version);
  if (meta.created) L.push("created on " + meta.created);
  L.push("");
  L.push("Settings :");
  if (settings.priceIncrease) L.push("prices increase by " + settings.priceIncrease + "%");
  if (settings.sellingRefund)  L.push("selling gives back " + settings.sellingRefund + "%");
  if (settings.background)    L.push("background : " + settings.background);
  if (settings.textColor)     L.push("text color : " + settings.textColor);

  for (const [sec, elems] of Object.entries(sections)) {
    if (!elems.length) continue;
    L.push("");
    L.push(sec + " :");
    for (const el of elems) {
      const id = (el.identifier || el.name || "element").replace(/[^a-zA-Z0-9]/g, "");
      L.push("*" + id);
      if (el.name)                   L.push("  named " + el.name);
      if (el.description)            L.push('  "' + el.description + '"');
      if (el.startsAt)               L.push("  starts at " + el.startsAt);
      if (el.showDigits)             L.push("  show " + el.showDigits + " digits");
      if (el.displayedAs)            L.push("  displayed as " + el.displayedAs);
      if (el.costs)                  L.push("  costs " + el.costs);
      if (el.gives)                  L.push("  gives " + el.gives);
      if (el.givesOnClick)           L.push("  gives " + el.givesOnClick);
      if (el.takes)                  L.push("  takes " + el.takes);
      if (el.takesOnClick)           L.push("  takes " + el.takesOnClick);
      if (el.says)                   L.push("  says " + el.says);
      if (el.multipliesEfficiency)   L.push("  multiplies efficiency of " + el.multipliesEfficiency);
      if (el.multipliesIncome)       L.push("  multiplies income of " + el.multipliesIncome);
      if (el.unlockAt)               L.push("  unlocks at " + el.unlockAt);
      if (el.unlocksWith)            L.push("  unlocks with " + el.unlocksWith);
      if (el.unlocks)                L.push("  unlocks " + el.unlocks);
      if (el.requires)               L.push("  requires " + el.requires);
      if (el.priceIncrease)          L.push("  price increases by " + el.priceIncrease + "%");
      L.push("  " + (el.visible ? "visible" : "hidden"));
      if (el.icon && project.icons && project.icons[el.icon]) {
        L.push("  // [icon:" + el.icon + "]");
      }
    }
  }
  return L.join("\n");
}

// ─── HTML EXPORT (builds a self-contained game) ───────────────────────────────

function buildGameHTML(project) {
  const igmSrc = exportToIGM(project);
  const iconsData = JSON.stringify(project.icons || {});
  const bg = project.settings.background || "#0d0f14";
  const fg = project.settings.textColor || "#e0e0e0";
  const title = (project.meta.name || "Idle Game").replace(/&/g,"&amp;").replace(/</g,"&lt;");
  const author = (project.meta.author || "").replace(/&/g,"&amp;").replace(/</g,"&lt;");

  // We build this as a joined array to avoid template literal nesting issues
  const parts = [];
  parts.push("<!DOCTYPE html><html lang=\"en\"><head>");
  parts.push("<meta charset=\"UTF-8\"/>");
  parts.push("<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"/>");
  parts.push("<title>" + title + "</title>");
  parts.push("<style>");
  parts.push("*{box-sizing:border-box;margin:0;padding:0}");
  parts.push("body{background:" + bg + ";color:" + fg + ";font-family:'Courier New',monospace;min-height:100vh;display:flex;flex-direction:column}");
  parts.push("header{padding:12px 18px;border-bottom:1px solid #39ff1428;display:flex;align-items:center;gap:12px;flex-shrink:0}");
  parts.push("header h1{font-size:1.3rem;color:#39ff14;letter-spacing:.06em}");
  parts.push(".by{font-size:.72rem;color:#666}");
  parts.push(".sbar{margin-left:auto;display:flex;gap:6px}");
  parts.push(".sbar button{background:#ffffff0d;border:1px solid #39ff1428;color:" + fg + ";padding:4px 10px;border-radius:3px;cursor:pointer;font-family:inherit;font-size:.78rem}");
  parts.push(".sbar button:hover{border-color:#39ff14;color:#39ff14}");
  parts.push("#layout{display:flex;flex:1;overflow:hidden}");
  parts.push(".col{flex:1;padding:12px;border-right:1px solid #39ff1428;overflow-y:auto;min-width:130px}");
  parts.push(".col:last-child{border-right:none}");
  parts.push(".ct{font-size:.68rem;letter-spacing:.14em;color:#39ff14;margin-bottom:10px;padding-bottom:5px;border-bottom:1px solid #39ff1428;text-transform:uppercase}");
  parts.push(".rr{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #ffffff08}");
  parts.push(".rn{flex:1}.ra{color:#39ff14;font-weight:bold;min-width:60px;text-align:right}");
  parts.push(".rt{font-size:.68rem;color:#666;min-width:50px;text-align:right}");
  parts.push(".card{background:#ffffff0d;border:1px solid #39ff1428;border-radius:4px;padding:9px 11px;margin-bottom:7px;transition:border-color .12s}");
  parts.push(".card:hover{border-color:#39ff1450}");
  parts.push(".ch{display:flex;align-items:center;gap:8px}");
  parts.push(".cn{font-weight:bold;font-size:.88rem;flex:1}");
  parts.push(".cc{font-size:.75rem;color:#39ff14;background:#39ff1418;padding:2px 7px;border-radius:10px;font-weight:bold}");
  parts.push(".cd{font-size:.7rem;color:#888;margin-top:4px;line-height:1.4}");
  parts.push(".cco{font-size:.72rem;color:#f5a623;margin-top:3px}");
  parts.push(".cp{font-size:.7rem;color:#aaffaa;margin-top:2px}");
  parts.push(".ca{display:flex;gap:5px;margin-top:7px}");
  parts.push(".btn{border:none;padding:4px 10px;border-radius:3px;cursor:pointer;font-family:inherit;font-size:.78rem;font-weight:bold}");
  parts.push(".btn:disabled{opacity:.32;cursor:not-allowed}");
  parts.push(".bb{background:#39ff1418;border:1px solid #39ff1438;color:#39ff14}");
  parts.push(".bb:not(:disabled):hover{background:#39ff1430}");
  parts.push(".bs{background:#f5a62315;border:1px solid #f5a62338;color:#f5a623}");
  parts.push(".bs:not(:disabled):hover{background:#f5a62328}");
  parts.push(".clk{background:#f5a62318;border:1px solid #f5a62340;color:#f5a623;padding:11px;width:100%;font-size:.95rem;display:flex;align-items:center;justify-content:center;gap:9px;border-radius:4px;cursor:pointer;font-family:inherit;font-weight:bold;margin-bottom:8px}");
  parts.push(".clk:hover{background:#f5a62330}");
  parts.push(".ph{background:#39ff1410;border:1px solid #39ff1428;border-radius:2px;flex-shrink:0}");
  parts.push(".ar{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:4px;margin-bottom:5px;border:1px solid #39ff1428}");
  parts.push(".ar.locked{opacity:.3;filter:grayscale(1)}.ar.unlocked{border-color:#f5a62330;background:#f5a62310}");
  parts.push("#notif{position:fixed;bottom:14px;right:14px;display:flex;flex-direction:column-reverse;gap:5px;pointer-events:none;z-index:99}");
  parts.push(".ni{background:#000d;border:1px solid #39ff1428;border-radius:3px;padding:5px 13px;font-size:.78rem;animation:nsIn .22s ease;max-width:260px}");
  parts.push("@keyframes nsIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}");
  parts.push("::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#39ff1428;border-radius:2px}");
  parts.push("</style></head><body>");
  parts.push("<header><h1>" + title + "</h1><span class=\"by\">by " + author + "</span>");
  parts.push("<div class=\"sbar\">");
  parts.push("<button id=\"igm-restart\">Restart</button>");
  parts.push("</div></header>");
  parts.push("<div id=\"layout\"></div><div id=\"notif\"></div>");
  parts.push("<div id=\"igm-error\" style=\"display:none;position:fixed;top:0;left:0;right:0;z-index:9999;background:#330000;color:#ffaaaa;font-family:monospace;font-size:12px;padding:10px 14px;white-space:pre-wrap;border-bottom:2px solid #ff4444;max-height:50vh;overflow:auto\"></div>");
  parts.push("<script>");
  parts.push("(function(){");
  parts.push("function __igmShowErr(label,e){var box=document.getElementById('igm-error');if(!box)return;box.style.display='block';box.textContent+=('\\n'+label+': '+(e&&e.message?e.message:e)+(e&&e.stack?('\\n'+e.stack):''));}");
  parts.push("window.addEventListener('error',function(ev){__igmShowErr('Uncaught',ev.error||ev.message);});");
  parts.push("window.addEventListener('unhandledrejection',function(ev){__igmShowErr('Promise',ev.reason);});");
  parts.push("try{");
  parts.push("var ICONS=" + iconsData + ";");
  parts.push("var SRC=" + JSON.stringify(igmSrc) + ";");
  parts.push(GAME_ENGINE_JS);
  parts.push("}catch(__e){__igmShowErr('Startup error',__e);}");
  parts.push("})();");
  parts.push("<\/script></body></html>");
  return parts.join("");
}

// ─── GAME ENGINE (injected into exported HTML) ────────────────────────────────
// Stored as a plain string constant — no template literals, no escaping issues.

const GAME_ENGINE_JS = [
  "function mkIco(id,sz){",
  "  var px=ICONS[id];if(!px)return null;",
  "  var NS='http://www.w3.org/2000/svg';",
  "  var svg=document.createElementNS(NS,'svg');",
  "  svg.setAttribute('width',sz);svg.setAttribute('height',sz);",
  "  svg.setAttribute('viewBox','0 0 16 16');",
  "  svg.setAttribute('shape-rendering','crispEdges');",
  "  svg.style.cssText='display:block;flex-shrink:0;pointer-events:none';",
  "  for(var r=0;r<16;r++){for(var c=0;c<16;c++){var col=px[r][c];if(col){var rect=document.createElementNS(NS,'rect');rect.setAttribute('x',c);rect.setAttribute('y',r);rect.setAttribute('width','1.02');rect.setAttribute('height','1.02');rect.setAttribute('fill',col);svg.appendChild(rect);}}}",
  "  return svg;",
  "}",
  "function ph(sz){var d=document.createElement('div');d.className='ph';d.style.cssText='width:'+sz+'px;height:'+sz+'px';return d;}",
  "function parseIGM(src){",
  "  var lines=src.split('\\n').map(function(l){return l.trim();}).filter(function(l){return l&&(l.indexOf('//')!==0||l.indexOf('[icon:')>=0);});",
  "  var G={cfg:{pi:110,sr:50},resources:[],clickables:[],buildings:[],upgrades:[],achievements:[]};",
  "  var sec=null,cur=null;",
  "  function push(){if(cur&&sec)G[sec].push(cur);}",
  "  for(var i=0;i<lines.length;i++){",
  "    var line=lines[i];var sl=line.toLowerCase();",
  "    if(sl.indexOf('resources')==0){push();sec='resources';cur=null;continue;}",
  "    if(sl.indexOf('clickables')==0){push();sec='clickables';cur=null;continue;}",
  "    if(sl.indexOf('buildings')==0){push();sec='buildings';cur=null;continue;}",
  "    if(sl.indexOf('upgrades')==0){push();sec='upgrades';cur=null;continue;}",
  "    if(sl.indexOf('achievements')==0){push();sec='achievements';cur=null;continue;}",
  "    if(sl.indexOf('prices increase by')==0){var m=line.match(/[\\d.]+/);if(m)G.cfg.pi=parseFloat(m[0]);continue;}",
  "    if(sl.indexOf('selling gives back')==0){var m2=line.match(/[\\d.]+/);if(m2)G.cfg.sr=parseFloat(m2[0]);continue;}",
  "    if(line.charAt(0)=='*'){push();cur={id:line.slice(1).trim(),name:line.slice(1).trim(),desc:'',visible:false,costs:[],gives:[],takes:[],unlocks:[],pi:G.cfg.pi,icon:null,start:0};continue;}",
  "    if(!cur)continue;",
  "    if(sl.indexOf('named ')==0)cur.name=line.slice(6).trim().split('|')[0];",
  "    else if(line.charAt(0)=='\"'&&line.charAt(line.length-1)=='\"')cur.desc=line.slice(1,-1);",
  "    else if(sl==='visible')cur.visible=true;",
  "    else if(sl==='hidden')cur.visible=false;",
  "    else if(sl.indexOf('starts at')==0){var m3=line.match(/[\\d.]+/);if(m3)cur.start=parseFloat(m3[0]);}",
  "    else if(sl.indexOf('costs ')==0){var m4=line.match(/costs\\s+([\\d.]+)\\s+(\\w+)/i);if(m4)cur.costs.push({a:parseFloat(m4[1]),r:m4[2]});}",
  "    else if(sl.indexOf('gives ')==0){var m5=line.match(/gives\\s+([\\d.]+)\\s+(\\w+)/i);if(m5)cur.gives.push({a:parseFloat(m5[1]),r:m5[2]});}",
  "    else if(sl.indexOf('takes ')==0){var m6=line.match(/takes\\s+([\\d.]+)\\s+(\\w+)/i);if(m6)cur.takes.push({a:parseFloat(m6[1]),r:m6[2]});}",
  "    else if(sl.indexOf('unlocks at ')==0){var m7=line.match(/unlocks at\\s+([\\d.]+)\\s+(\\w+)/i);if(m7)cur.unlockAt={a:parseFloat(m7[1]),r:m7[2]};}",
  "    else if(sl.indexOf('unlocks with ')==0){cur.unlocksWith=line.slice(13).trim();}",
  "    else if(sl.indexOf('unlocks ')==0){cur.unlocks.push(line.slice(8).trim());}",
  "    else if(sl.indexOf('price increases by')==0){var m8=line.match(/[\\d.]+/);if(m8)cur.pi=parseFloat(m8[0]);}",
  "    else if(sl.indexOf('multiplies efficiency of')==0){var m9=line.match(/of\\s+(\\w+)\\s+by\\s+([\\d.]+)%/i);if(m9)cur.multEff={t:m9[1],p:parseFloat(m9[2])};}",
  "    else if(sl.indexOf('multiplies income of')==0){var m10=line.match(/of\\s+(\\w+)\\s+by\\s+([\\d.]+)%/i);if(m10)cur.multInc={r:m10[1],p:parseFloat(m10[2])};}",
  "    else if(line.indexOf('[icon:')>=0){var mi=line.match(/\\[icon:([^\\]]+)\\]/);if(mi)cur.icon=mi[1];}",
  "  }",
  "  push();return G;",
  "}",
  "var G=parseIGM(SRC);",
  "function allEls(){return G.resources.concat(G.clickables,G.buildings,G.upgrades,G.achievements);}",
  "function byId(id){return allEls().find(function(e){return e.id.toLowerCase()===id.toLowerCase();});}",
  "var S={res:{},bldg:{},upg:{},ach:{},t:Date.now()};",
  "G.resources.forEach(function(r){S.res[r.id.toLowerCase()]={v:r.start||0,vis:r.visible};});",
  "G.buildings.forEach(function(b){S.bldg[b.id.toLowerCase()]=b.start||0;});",
  "var INIT_VIS={};allEls().forEach(function(e){INIT_VIS[e.id]=e.visible;});",
  "function resetGame(){",
  "  S={res:{},bldg:{},upg:{},ach:{},t:Date.now()};",
  "  G.resources.forEach(function(r){S.res[r.id.toLowerCase()]={v:r.start||0,vis:r.visible};});",
  "  G.buildings.forEach(function(b){S.bldg[b.id.toLowerCase()]=b.start||0;});",
  "  allEls().forEach(function(e){e.visible=INIT_VIS[e.id];});",
  "  render();",
  "  notif('Game restarted!','#f5a623');",
  "}",
  "function getR(id){return(S.res[id.toLowerCase()]||{}).v||0;}",
  "function setR(id,v){var k=id.toLowerCase();if(S.res[k])S.res[k].v=Math.max(0,v);}",
  "function getB(id){return S.bldg[id.toLowerCase()]||0;}",
  "function bCost(b){return Math.ceil((b.costs[0]?b.costs[0].a:0)*Math.pow((b.pi||110)/100,getB(b.id)));}",
  "function effM(bid){var m=1;G.upgrades.forEach(function(u){if(S.upg[u.id.toLowerCase()]&&u.multEff&&u.multEff.t.toLowerCase()===bid.toLowerCase())m*=u.multEff.p/100;});return m;}",
  "function incM(rid){var m=1;G.upgrades.forEach(function(u){if(S.upg[u.id.toLowerCase()]&&u.multInc&&u.multInc.r.toLowerCase()===rid.toLowerCase())m*=u.multInc.p/100;});return m;}",
  "function rateFor(rid){var r=0;G.buildings.forEach(function(b){var n=getB(b.id);if(!n)return;b.gives.forEach(function(g){if(g.r.toLowerCase()===rid.toLowerCase())r+=g.a*n*effM(b.id);});});return r;}",
  "function canSpend(costs){for(var i=0;i<costs.length;i++){var c=costs[i];var h=(S.res[c.r.toLowerCase()]!==undefined)?getR(c.r):getB(c.r);if(h<c.a)return false;}return true;}",
  "function spend(costs){costs.forEach(function(c){setR(c.r,getR(c.r)-c.a);});}",
  "function doUnl(ids){ids.forEach(function(id){var el=byId(id);if(el)el.visible=true;});}",
  "function tick(){",
  "  var now=Date.now();var dt=(now-S.t)/1000;S.t=now;",
  "  G.buildings.forEach(function(b){var n=getB(b.id);if(!n)return;var eff=effM(b.id);",
  "    b.gives.forEach(function(g){setR(g.r,getR(g.r)+g.a*n*eff*dt*incM(g.r));});",
  "    b.takes.forEach(function(t){setR(t.r,getR(t.r)-t.a*n*dt);});",
  "  });",
  "  var changed=false;",
  "  allEls().forEach(function(el){",
  "    if(el.unlockAt){var h=(S.res[el.unlockAt.r.toLowerCase()]!==undefined)?getR(el.unlockAt.r):getB(el.unlockAt.r);if(h>=el.unlockAt.a&&!el.visible){el.visible=true;changed=true;}}",
  "    if(el.unlocksWith){var t=byId(el.unlocksWith);if(t&&t.visible&&!el.visible){el.visible=true;changed=true;}}",
  "  });",
  "  G.achievements.forEach(function(a){",
  "    if(S.ach[a.id.toLowerCase()])return;",
  "    if(a.unlockAt){var h=(S.res[a.unlockAt.r.toLowerCase()]!==undefined)?getR(a.unlockAt.r):getB(a.unlockAt.r);",
  "      if(h>=a.unlockAt.a){S.ach[a.id.toLowerCase()]=true;changed=true;notif('Trophy: '+a.name,'#f5a623');}}",
  "  });",
  "  if(changed){render();}else{refresh();}",
  "}",
  "function refresh(){",
  "  G.resources.filter(function(r){return r.visible;}).forEach(function(r){",
  "    var amtEl=document.getElementById('amt_'+r.id.toLowerCase());if(amtEl)amtEl.textContent=fmt(getR(r.id));",
  "    var rateEl=document.getElementById('rate_'+r.id.toLowerCase());if(rateEl){var rt=rateFor(r.id);rateEl.textContent=rt>0?('+'+fmtRate(rt)+' per second'):'';}",
  "  });",
  "  G.buildings.filter(function(b){return b.visible;}).forEach(function(b){",
  "    var bn=document.getElementById('bcnt_'+b.id.toLowerCase());if(bn)bn.textContent=getB(b.id);",
  "    var buy=document.getElementById('bbuy_'+b.id.toLowerCase());if(buy){var res=(b.costs[0]||{}).r||'';buy.disabled=(getR(res)<bCost(b));}",
  "  });",
  "}",
  "function notif(msg,color){var el=document.createElement('div');el.className='ni';el.textContent=msg;el.style.color=color||'#e0e0e0';document.getElementById('notif').prepend(el);setTimeout(function(){el.remove();},2800);}",
  "function fmt(n){if(n>=1e12)return(n/1e12).toFixed(2)+'T';if(n>=1e9)return(n/1e9).toFixed(2)+'B';if(n>=1e6)return(n/1e6).toFixed(2)+'M';if(n>=1e3)return(n/1e3).toFixed(1)+'K';return Math.floor(n).toLocaleString();}",
  "function fmtRate(n){if(n>=1e3)return fmt(n);if(n>=10)return n.toFixed(1);if(n>0)return n.toFixed(2);return '0';}",
  "var cols={};",
  "function mkTitle(text){var h=document.createElement('div');h.className='ct';h.textContent=text;return h;}",
  "function buildLayout(){",
  "  var L=document.getElementById('layout');L.innerHTML='';",
  "  [['res','Resources'],['act','Actions'],['bld','Buildings'],['upg','Upgrades'],['ach','Achievements']].forEach(function(pair){",
  "    var d=document.createElement('div');d.className='col';d.id='c_'+pair[0];",
  "    var h=document.createElement('div');h.className='ct';h.textContent=pair[1];",
  "    d.appendChild(h);L.appendChild(d);cols[pair[0]]=d;",
  "  });",
  "}",
  "buildLayout();",
  "function render(){",
  "  var rc=cols['res'];rc.innerHTML='';rc.appendChild(mkTitle('Resources'));",
  "  var visRes=G.resources.filter(function(r){return r.visible;});",
  "  if(visRes.length===0){var none=document.createElement('div');none.style.cssText='color:#555;font-size:.75rem;font-style:italic';none.textContent='(no resources yet)';rc.appendChild(none);}",
  "  visRes.forEach(function(r){",
  "    var row=document.createElement('div');row.className='rr';",
  "    row.appendChild(mkIco(r.icon,22)||ph(22));",
  "    var info=document.createElement('div');info.style.cssText='flex:1;min-width:0';",
  "    var amtLine=document.createElement('div');amtLine.style.cssText='display:flex;align-items:baseline;gap:5px';",
  "    var amt=document.createElement('span');amt.className='ra';amt.id='amt_'+r.id.toLowerCase();amt.style.cssText='color:#39ff14;font-weight:bold;font-size:1.05rem';amt.textContent=fmt(getR(r.id));amtLine.appendChild(amt);",
  "    var nm=document.createElement('span');nm.className='rn';nm.style.cssText='font-size:.85rem;opacity:.9';nm.textContent=r.name;amtLine.appendChild(nm);",
  "    info.appendChild(amtLine);",
  "    var rate=rateFor(r.id);",
  "    var rt=document.createElement('div');rt.className='rt';rt.id='rate_'+r.id.toLowerCase();rt.style.cssText='font-size:.68rem;color:#888';rt.textContent=rate>0?('+'+fmtRate(rate)+' per second'):'';info.appendChild(rt);",
  "    row.appendChild(info);",
  "    rc.appendChild(row);",
  "  });",
  "  var ac=cols['act'];ac.innerHTML='';ac.appendChild(mkTitle('Actions'));",
  "  G.clickables.filter(function(c){return c.visible;}).forEach(function(cl){",
  "    var btn=document.createElement('button');btn.className='clk';",
  "    var ico=mkIco(cl.icon,20);if(ico)btn.appendChild(ico);",
  "    btn.appendChild(document.createTextNode(cl.name));",
  "    btn.addEventListener('click',function(){",
  "      try{",
  "      cl.gives.forEach(function(g){setR(g.r,getR(g.r)+g.a*incM(g.r));});",
  "      cl.takes.forEach(function(t){setR(t.r,getR(t.r)-t.a);});",
  "      doUnl(cl.unlocks||[]);if(cl.says)notif(cl.says);render();",
  "      }catch(__ce){__igmShowErr('Click error',__ce);}",
  "    });",
  "    ac.appendChild(btn);",
  "    if(cl.desc){var dd=document.createElement('div');dd.className='cd';dd.style.marginBottom='8px';dd.textContent=cl.desc;ac.appendChild(dd);}",
  "  });",
  "  var bc=cols['bld'];bc.innerHTML='';bc.appendChild(mkTitle('Buildings'));",
  "  G.buildings.filter(function(b){return b.visible;}).forEach(function(b){",
  "    var card=document.createElement('div');card.className='card';",
  "    var hdr=document.createElement('div');hdr.className='ch';",
  "    hdr.appendChild(mkIco(b.icon,26)||ph(26));",
  "    var nm=document.createElement('span');nm.className='cn';nm.textContent=b.name;hdr.appendChild(nm);",
  "    var cnt=document.createElement('span');cnt.className='cc';cnt.id='bcnt_'+b.id.toLowerCase();cnt.textContent=getB(b.id);hdr.appendChild(cnt);",
  "    card.appendChild(hdr);",
  "    if(b.desc){var dd=document.createElement('div');dd.className='cd';dd.textContent=b.desc;card.appendChild(dd);}",
  "    var cost=bCost(b);var res=(b.costs[0]||{}).r||'';",
  "    if(res){var cc=document.createElement('div');cc.className='cco';cc.textContent='Cost: '+fmt(cost)+' '+res;card.appendChild(cc);}",
  "    var prods=b.gives.map(function(g){return{a:g.a*getB(b.id)*effM(b.id),r:g.r};}).filter(function(g){return g.a>0;});",
  "    if(prods.length){var pp=document.createElement('div');pp.className='cp';pp.textContent='Prod: '+prods.map(function(g){return fmt(g.a)+' '+g.r+'/s';}).join(', ');card.appendChild(pp);}",
  "    var acts=document.createElement('div');acts.className='ca';",
  "    var buy=document.createElement('button');buy.className='btn bb';buy.id='bbuy_'+b.id.toLowerCase();buy.textContent='Buy';",
  "    buy.disabled=(getR(res)<cost);",
  "    buy.addEventListener('click',function(){if(getR(res)<cost)return;setR(res,getR(res)-cost);S.bldg[b.id.toLowerCase()]=(S.bldg[b.id.toLowerCase()]||0)+1;doUnl(b.unlocks);notif('Bought '+b.name,'#39ff14');render();});",
  "    acts.appendChild(buy);",
  "    if(getB(b.id)>0){var sell=document.createElement('button');sell.className='btn bs';sell.textContent='Sell';sell.addEventListener('click',function(){S.bldg[b.id.toLowerCase()]-=1;var ref=cost*(G.cfg.sr/100);setR(res,getR(res)+ref);notif('Sold '+b.name,'#f5a623');render();});acts.appendChild(sell);}",
  "    card.appendChild(acts);bc.appendChild(card);",
  "  });",
  "  var uc=cols['upg'];uc.innerHTML='';uc.appendChild(mkTitle('Upgrades'));",
  "  G.upgrades.filter(function(u){return u.visible;}).forEach(function(u){",
  "    var owned=S.upg[u.id.toLowerCase()];",
  "    var card=document.createElement('div');card.className='card';card.style.opacity=owned?'0.5':'1';",
  "    var hdr=document.createElement('div');hdr.className='ch';",
  "    hdr.appendChild(mkIco(u.icon,26)||ph(26));",
  "    var nm=document.createElement('span');nm.className='cn';nm.textContent=u.name;hdr.appendChild(nm);",
  "    if(owned){var ok=document.createElement('span');ok.style.cssText='font-size:.7rem;color:#39ff14';ok.textContent='✓';hdr.appendChild(ok);}",
  "    card.appendChild(hdr);",
  "    if(u.desc){var dd=document.createElement('div');dd.className='cd';dd.textContent=u.desc;card.appendChild(dd);}",
  "    if(u.costs.length){var cc=document.createElement('div');cc.className='cco';cc.textContent='Cost: '+u.costs.map(function(c){return fmt(c.a)+' '+c.r;}).join(', ');card.appendChild(cc);}",
  "    if(!owned){var buy=document.createElement('button');buy.className='btn bb';buy.textContent='Purchase';",
  "      buy.disabled=!canSpend(u.costs);",
  "      buy.addEventListener('click',function(){if(!canSpend(u.costs)){notif('Not enough resources!','#ff5555');return;}spend(u.costs);S.upg[u.id.toLowerCase()]=true;doUnl(u.unlocks);notif('Upgraded: '+u.name,'#aaffaa');render();});",
  "      card.appendChild(buy);}",
  "    uc.appendChild(card);",
  "  });",
  "  var chc=cols['ach'];chc.innerHTML='';chc.appendChild(mkTitle('Achievements'));",
  "  G.achievements.forEach(function(a){",
  "    var earned=S.ach[a.id.toLowerCase()];",
  "    var row=document.createElement('div');row.className='ar '+(earned?'unlocked':'locked');",
  "    row.appendChild(mkIco(a.icon,20)||ph(20));",
  "    var info=document.createElement('div');",
  "    var nm=document.createElement('div');nm.style.cssText='font-size:.82rem;font-weight:bold';nm.textContent=earned?a.name:'???';info.appendChild(nm);",
  "    if(earned&&a.desc){var dd=document.createElement('div');dd.style.cssText='font-size:.68rem;color:#888;margin-top:2px';dd.textContent=a.desc;info.appendChild(dd);}",
  "    row.appendChild(info);chc.appendChild(row);",
  "  });",
  "}",
  "render();",
  "setInterval(tick,50);",
  "var __rb=document.getElementById('igm-restart');if(__rb)__rb.addEventListener('click',resetGame);",
].join("\n");

// ─── SHARED STYLES ────────────────────────────────────────────────────────────

const S_INPUT = {
  background:"#1a1f2e", border:"1px solid #39ff1430", color:"#e0e0e0",
  padding:"4px 8px", borderRadius:3, fontFamily:"monospace", outline:"none", width:"100%"
};

const S_TH = {
  padding:"5px 7px", borderBottom:"1px solid #39ff1440", textAlign:"left",
  color:"#39ff14", fontFamily:"monospace", fontSize:10, letterSpacing:".07em",
  fontWeight:"bold", whiteSpace:"nowrap", background:"#0a0c11",
  position:"sticky", top:0, zIndex:2
};

const S_TD = {
  padding:"4px 5px", borderBottom:"1px solid #39ff140c", verticalAlign:"top", paddingTop:5
};

function btn(bg = "#2a3040", color = "#e0e0e0") {
  return {
    background: bg, color, border:"none", borderRadius:3,
    padding:"5px 10px", cursor:"pointer", fontFamily:"monospace",
    fontSize:12, fontWeight:"bold"
  };
}

// ─── MINI ICON ────────────────────────────────────────────────────────────────

function MiniIcon({ pixels, size = 16 }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    if (!el || !pixels) return;
    const ctx = el.getContext("2d");
    ctx.clearRect(0, 0, 16, 16);
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 16; c++) {
        if (pixels[r] && pixels[r][c]) {
          ctx.fillStyle = pixels[r][c];
          ctx.fillRect(c, r, 1, 1);
        }
      }
    }
  }, [pixels]);
  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      style={{ imageRendering:"pixelated", width:size, height:size, flexShrink:0, display:"block" }}
    />
  );
}

// ─── COST EDITOR ─────────────────────────────────────────────────────────────

function CostEditor({ value, onChange, resourceIds, label }) {
  const [open, setOpen] = useState(false);
  const chips = useMemo(() => parseCostString(value), [value]);

  function setChips(arr) { onChange(costArrayToString(arr)); }
  function addChip() { setChips([...chips, { amt:"1", res: resourceIds[0] || "" }]); }
  function removeChip(i) { const a = [...chips]; a.splice(i, 1); setChips(a); }
  function updateChip(i, key, val) {
    const a = chips.map(c => ({ ...c }));
    a[i][key] = val;
    setChips(a);
  }

  if (!open) {
    return (
      <div style={{ display:"flex", alignItems:"center", gap:4, cursor:"pointer", flexWrap:"wrap" }} onClick={() => setOpen(true)}>
        {chips.length === 0
          ? <span style={{ color:"#39ff1440", fontSize:10, fontStyle:"italic" }}>+ add</span>
          : chips.map((c, i) => (
            <span key={i} style={{ background:"#39ff1415", border:"1px solid #39ff1435", borderRadius:10, padding:"2px 7px", fontSize:10, display:"flex", alignItems:"center", gap:3 }}>
              <span style={{ color:"#f5a623", fontWeight:"bold" }}>{c.amt || "?"}</span>
              <span style={{ color:"#aaa" }}>{c.res || "?"}</span>
            </span>
          ))
        }
        <span style={{ color:"#39ff1440", fontSize:9 }}>✏️</span>
      </div>
    );
  }

  return (
    <div style={{ background:"#1a1f2e", border:"1px solid #39ff1440", borderRadius:4, padding:"7px 8px", minWidth:170, zIndex:50 }}>
      <div style={{ fontSize:9, color:"#39ff14", letterSpacing:".08em", marginBottom:5 }}>{label || "AMOUNTS"}</div>
      {chips.map((c, i) => (
        <div key={i} style={{ display:"flex", gap:4, alignItems:"center", marginBottom:4 }}>
          <input
            value={c.amt}
            onChange={e => updateChip(i, "amt", e.target.value)}
            style={{ ...S_INPUT, width:52, fontSize:11, padding:"2px 5px" }}
            placeholder="amt"
            type="number"
            min="0"
          />
          {resourceIds.length > 0
            ? (
              <select
                value={c.res}
                onChange={e => updateChip(i, "res", e.target.value)}
                style={{ ...S_INPUT, flex:1, fontSize:11, padding:"2px 4px" }}
              >
                {resourceIds.map(id => <option key={id} value={id}>{id}</option>)}
                {c.res && !resourceIds.includes(c.res) && <option value={c.res}>{c.res}</option>}
              </select>
            )
            : (
              <input
                value={c.res}
                onChange={e => updateChip(i, "res", e.target.value)}
                style={{ ...S_INPUT, flex:1, fontSize:11, padding:"2px 5px" }}
                placeholder="resource id"
              />
            )
          }
          <button onClick={() => removeChip(i)} style={{ ...btn("#550000"), fontSize:9, padding:"2px 5px" }}>✕</button>
        </div>
      ))}
      <div style={{ display:"flex", gap:5, marginTop:4 }}>
        <button onClick={addChip} style={{ ...btn("#1a2030"), fontSize:9, padding:"2px 8px", color:"#39ff14", border:"1px solid #39ff1430", flex:1 }}>+ Add</button>
        <button onClick={() => setOpen(false)} style={{ ...btn("#39ff14", "#000"), fontSize:9, padding:"2px 8px" }}>Done</button>
      </div>
    </div>
  );
}

// ─── EFFICIENCY EDITOR ────────────────────────────────────────────────────────

function EfficiencyEditor({ value, onChange, buildingIds }) {
  const [open, setOpen] = useState(false);
  const parsed = useMemo(() => {
    const m = value && value.match(/^(\w+)\s+by\s+([\d.]+)%?/i);
    return m ? { target:m[1], pct:m[2] } : { target:"", pct:"200" };
  }, [value]);

  function save(target, pct) {
    onChange(target && pct ? target + " by " + pct + "%" : "");
  }

  if (!open) {
    return (
      <div style={{ display:"flex", alignItems:"center", gap:4, cursor:"pointer" }} onClick={() => setOpen(true)}>
        {value
          ? (
            <span style={{ background:"#8800ff22", border:"1px solid #8800ff55", borderRadius:10, padding:"2px 7px", fontSize:10, color:"#cc88ff" }}>
              <span style={{ color:"#f5a623", fontWeight:"bold" }}>{parsed.pct}%</span>
              <span style={{ color:"#aaa" }}> {parsed.target}</span>
            </span>
          )
          : <span style={{ color:"#39ff1440", fontSize:10, fontStyle:"italic" }}>+ add</span>
        }
        <span style={{ color:"#39ff1440", fontSize:9 }}>✏️</span>
      </div>
    );
  }

  return (
    <div style={{ background:"#1a1f2e", border:"1px solid #8800ff55", borderRadius:4, padding:"7px 8px", minWidth:160 }}>
      <div style={{ fontSize:9, color:"#cc88ff", letterSpacing:".08em", marginBottom:5 }}>MULTIPLY EFFICIENCY</div>
      <div style={{ display:"flex", gap:4, alignItems:"center", marginBottom:4 }}>
        {buildingIds.length > 0
          ? (
            <select value={parsed.target} onChange={e => save(e.target.value, parsed.pct)} style={{ ...S_INPUT, flex:1, fontSize:11, padding:"2px 4px" }}>
              <option value="">— building —</option>
              {buildingIds.map(id => <option key={id} value={id}>{id}</option>)}
              {parsed.target && !buildingIds.includes(parsed.target) && <option value={parsed.target}>{parsed.target}</option>}
            </select>
          )
          : <input value={parsed.target} onChange={e => save(e.target.value, parsed.pct)} style={{ ...S_INPUT, flex:1, fontSize:11, padding:"2px 5px" }} placeholder="building id" />
        }
        <span style={{ color:"#aaa", fontSize:10 }}>by</span>
        <input value={parsed.pct} onChange={e => save(parsed.target, e.target.value)} style={{ ...S_INPUT, width:50, fontSize:11, padding:"2px 4px" }} type="number" />
        <span style={{ color:"#aaa", fontSize:10 }}>%</span>
      </div>
      <button onClick={() => setOpen(false)} style={{ ...btn("#39ff14", "#000"), fontSize:9, padding:"2px 8px", width:"100%" }}>Done</button>
    </div>
  );
}

// ─── IDENTIFIER EDITOR ────────────────────────────────────────────────────────

function IdentifierEditor({ value, onChange, allIds, label }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <div style={{ display:"flex", alignItems:"center", gap:4, cursor:"pointer" }} onClick={() => setOpen(true)}>
        {value
          ? <span style={{ background:"#004488", border:"1px solid #0088ff44", borderRadius:10, padding:"2px 7px", fontSize:10, color:"#88ccff" }}>{value}</span>
          : <span style={{ color:"#39ff1440", fontSize:10, fontStyle:"italic" }}>none</span>
        }
        <span style={{ color:"#39ff1440", fontSize:9 }}>✏️</span>
      </div>
    );
  }

  return (
    <div style={{ background:"#1a1f2e", border:"1px solid #0088ff44", borderRadius:4, padding:"7px 8px", minWidth:150 }}>
      <div style={{ fontSize:9, color:"#88ccff", letterSpacing:".08em", marginBottom:5 }}>{label || "IDENTIFIER"}</div>
      <select value={value || ""} onChange={e => onChange(e.target.value)} style={{ ...S_INPUT, width:"100%", fontSize:11, padding:"2px 4px", marginBottom:4 }}>
        <option value="">— none —</option>
        {allIds.map(id => <option key={id} value={id}>{id}</option>)}
        {value && !allIds.includes(value) && <option value={value}>{value}</option>}
      </select>
      <input value={value || ""} onChange={e => onChange(e.target.value)} style={{ ...S_INPUT, width:"100%", fontSize:11, padding:"2px 5px", marginBottom:4 }} placeholder="or type id" />
      <button onClick={() => setOpen(false)} style={{ ...btn("#39ff14", "#000"), fontSize:9, padding:"2px 8px", width:"100%" }}>Done</button>
    </div>
  );
}

// ─── ICON EDITOR ─────────────────────────────────────────────────────────────

const TOOLS = [
  { id:"draw",     icon:"✏️", label:"Draw",   key:"D" },
  { id:"erase",    icon:"⬜", label:"Erase",  key:"E" },
  { id:"fill",     icon:"🪣", label:"Fill",   key:"F" },
  { id:"eyedrop",  icon:"💧", label:"Pick",   key:"I" },
];

function IconEditor({ icons, initialId, onSave, onClose }) {
  const allIds = Object.keys(icons);
  const firstId = (initialId && icons[initialId]) ? initialId : (allIds[0] || "");
  const [iconId, setIconId] = useState(firstId);
  const [pixels, setPixels] = useState(() => firstId && icons[firstId] ? icons[firstId].map(r => [...r]) : EMPTY_ICON());
  const [color, setColor] = useState("#39ff14");
  const [tool, setTool] = useState("draw");
  const [drawing, setDrawing] = useState(false);
  const [hist, setHist] = useState([]);
  const [future, setFuture] = useState([]);
  const [newName, setNewName] = useState("");
  const [zoom, setZoom] = useState(20);
  const prevRef = useRef();

  useEffect(() => {
    if (iconId && icons[iconId]) {
      setPixels(icons[iconId].map(r => [...r]));
    } else {
      setPixels(EMPTY_ICON());
    }
    setHist([]);
    setFuture([]);
  }, [iconId]);

  const pushHist = useCallback((px) => {
    setHist(h => [...h.slice(-49), px]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    if (!hist.length) return;
    setFuture(f => [pixels, ...f]);
    setPixels(hist[hist.length - 1]);
    setHist(h => h.slice(0, -1));
  }, [hist, pixels]);

  const redo = useCallback(() => {
    if (!future.length) return;
    setHist(h => [...h, pixels]);
    setPixels(future[0]);
    setFuture(f => f.slice(1));
  }, [future, pixels]);

  function floodFill(px, r0, c0, from, to) {
    if (from === to) return px;
    const g = px.map(row => [...row]);
    const stack = [[r0, c0]];
    while (stack.length) {
      const [r, c] = stack.pop();
      if (r < 0 || r > 15 || c < 0 || c > 15 || g[r][c] !== from) continue;
      g[r][c] = to;
      stack.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);
    }
    return g;
  }

  function applyTool(r, c, px) {
    if (tool === "eyedrop") { setColor(px[r][c] || ""); setTool("draw"); return px; }
    if (tool === "fill") return floodFill(px, r, c, px[r][c], color);
    const g = px.map(row => [...row]);
    g[r][c] = tool === "erase" ? "" : color;
    return g;
  }

  function startPaint(r, c) {
    pushHist(pixels);
    const n = applyTool(r, c, pixels);
    setPixels(n);
    setDrawing(true);
  }

  function contPaint(r, c) {
    if (!drawing || tool === "fill" || tool === "eyedrop") return;
    setPixels(prev => {
      const g = prev.map(row => [...row]);
      g[r][c] = tool === "erase" ? "" : color;
      return g;
    });
  }

  useEffect(() => {
    function handler(e) {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === "z") { e.preventDefault(); undo(); }
        if (e.key === "y" || e.key === "Z") { e.preventDefault(); redo(); }
      }
      if (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "SELECT") return;
      if (e.key === "d") setTool("draw");
      if (e.key === "e") setTool("erase");
      if (e.key === "f") setTool("fill");
      if (e.key === "i") setTool("eyedrop");
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo]);

  useEffect(() => {
    const el = prevRef.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    ctx.clearRect(0, 0, 64, 64);
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 16; c++) {
        if (pixels[r][c]) {
          ctx.fillStyle = pixels[r][c];
          ctx.fillRect(c * 4, r * 4, 4, 4);
        }
      }
    }
  }, [pixels]);

  function handleCreate() {
    if (!newName.trim()) return;
    const id = newName.trim().replace(/[^a-zA-Z0-9]/g, "");
    if (!id) return;
    onSave(id, EMPTY_ICON());
    setIconId(id);
    setNewName("");
    setPixels(EMPTY_ICON());
    setHist([]);
    setFuture([]);
  }

  return (
    <div
      style={{ position:"fixed", inset:0, background:"#000c", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center" }}
      onMouseUp={() => setDrawing(false)}
    >
      <div style={{ background:"#0d0f14", border:"1px solid #39ff1450", borderRadius:7, padding:18, width:650, maxHeight:"94vh", overflow:"auto", display:"flex", flexDirection:"column", gap:12, fontFamily:"monospace" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <span style={{ color:"#39ff14", fontWeight:"bold", fontSize:13, letterSpacing:".1em" }}>ICON EDITOR</span>
          <div style={{ display:"flex", gap:6 }}>
            <button onClick={undo} disabled={!hist.length} style={{ ...btn("#2a3040"), fontSize:10, opacity: hist.length ? 1 : 0.35 }}>Undo</button>
            <button onClick={redo} disabled={!future.length} style={{ ...btn("#2a3040"), fontSize:10, opacity: future.length ? 1 : 0.35 }}>Redo</button>
            <button onClick={onClose} style={{ ...btn("#550000"), fontSize:10 }}>Close</button>
          </div>
        </div>

        <div style={{ background:"#1a1f2e", borderRadius:4, border:"1px solid #39ff1418", padding:"7px 8px 5px", display:"flex", flexWrap:"wrap", gap:5, alignItems:"center" }}>
          {Object.keys(icons).map(id => (
            <button key={id} onClick={() => setIconId(id)} style={{ ...btn(id === iconId ? "#39ff14" : "#2a3040"), color: id === iconId ? "#000" : "#aaa", fontSize:10, padding:"3px 8px", display:"flex", alignItems:"center", gap:4 }}>
              <MiniIcon pixels={icons[id]} size={12} />
              {id}
            </button>
          ))}
          <div style={{ display:"flex", gap:4, marginLeft:"auto", alignItems:"center" }}>
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="new icon name"
              onKeyDown={e => e.key === "Enter" && handleCreate()}
              style={{ ...S_INPUT, width:96, fontSize:10, padding:"3px 6px" }}
            />
            <button onClick={handleCreate} style={{ ...btn("#39ff14", "#000"), fontSize:10, padding:"3px 8px" }}>+ Create</button>
          </div>
        </div>

        {iconId ? (
          <div style={{ display:"flex", gap:14 }}>
            <div>
              <div style={{ display:"flex", gap:5, alignItems:"center", marginBottom:5 }}>
                <span style={{ fontSize:9, color:"#555" }}>ZOOM</span>
                {[14, 18, 22, 26].map(z => (
                  <button key={z} onClick={() => setZoom(z)} style={{ ...btn(z === zoom ? "#39ff14" : "#1a1f2e"), color: z === zoom ? "#000" : "#888", fontSize:9, padding:"2px 5px" }}>{z}</button>
                ))}
              </div>
              <div
                style={{ display:"grid", gridTemplateColumns:"repeat(16," + zoom + "px)", cursor:"crosshair", border:"2px solid #39ff1435", userSelect:"none", background:"repeating-conic-gradient(#1e1e1e 0% 25%,#141414 0% 50%) 0 0/8px 8px" }}
                onMouseLeave={() => setDrawing(false)}
              >
                {pixels.map((row, r) => row.map((px, c) => (
                  <div
                    key={r + "-" + c}
                    style={{ width:zoom, height:zoom, background: px || "transparent", borderRight:(c + 1) % 4 === 0 ? "1px solid #ffffff09" : "none", borderBottom:(r + 1) % 4 === 0 ? "1px solid #ffffff09" : "none" }}
                    onMouseDown={() => startPaint(r, c)}
                    onMouseEnter={() => contPaint(r, c)}
                    onMouseUp={() => setDrawing(false)}
                  />
                )))}
              </div>
            </div>

            <div style={{ flex:1, display:"flex", flexDirection:"column", gap:10, minWidth:0 }}>
              <div style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
                <div>
                  <div style={{ fontSize:9, color:"#555", marginBottom:3 }}>PREVIEW</div>
                  <canvas
                    ref={prevRef}
                    width={64} height={64}
                    style={{ imageRendering:"pixelated", width:64, height:64, display:"block", border:"1px solid #39ff1430", background:"repeating-conic-gradient(#1e1e1e 0% 25%,#141414 0% 50%) 0 0/8px 8px" }}
                  />
                </div>
                <div>
                  <div style={{ fontSize:9, color:"#555", marginBottom:3 }}>SIZES</div>
                  {[16, 24, 32].map(sz => (
                    <canvas
                      key={sz}
                      ref={el => {
                        if (!el) return;
                        el.width = 16; el.height = 16;
                        const ctx = el.getContext("2d");
                        ctx.clearRect(0, 0, 16, 16);
                        for (let r = 0; r < 16; r++) {
                          for (let c = 0; c < 16; c++) {
                            if (pixels[r][c]) { ctx.fillStyle = pixels[r][c]; ctx.fillRect(c, r, 1, 1); }
                          }
                        }
                      }}
                      style={{ imageRendering:"pixelated", width:sz, height:sz, display:"block", marginBottom:4, border:"1px solid #39ff1418", background:"repeating-conic-gradient(#1e1e1e 0% 25%,#141414 0% 50%) 0 0/4px 4px" }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize:9, color:"#555", marginBottom:3 }}>TOOLS</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:4 }}>
                  {TOOLS.map(t => (
                    <button
                      key={t.id}
                      onClick={() => setTool(t.id)}
                      title={t.label + " [" + t.key + "]"}
                      style={{ ...btn(tool === t.id ? "#f5a623" : "#1a1f2e"), fontSize:10, padding:"5px 4px", display:"flex", alignItems:"center", justifyContent:"center", gap:4 }}
                    >
                      <span>{t.icon}</span>
                      <span>{t.label}</span>
                      <span style={{ opacity:.4, fontSize:8 }}>[{t.key}]</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize:9, color:"#555", marginBottom:3 }}>COLOR</div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:3, marginBottom:5 }}>
                  <div
                    onClick={() => { setColor(""); setTool("erase"); }}
                    style={{ width:22, height:22, border:"2px solid " + (color === "" ? "#fff" : "#39ff1418"), borderRadius:2, cursor:"pointer", background:"repeating-conic-gradient(#333 0% 25%,#222 0% 50%) 0 0/6px 6px" }}
                  />
                  {PALETTE.map((p, i) => (
                    <div
                      key={i}
                      onClick={() => { setColor(p); setTool("draw"); }}
                      style={{ width:22, height:22, background:p, borderRadius:2, cursor:"pointer", border:"2px solid " + (p === color ? "#fff" : "transparent") }}
                    />
                  ))}
                </div>
                <div style={{ display:"flex", gap:5, alignItems:"center" }}>
                  <input
                    type="color"
                    value={color || "#000000"}
                    onChange={e => { setColor(e.target.value); setTool("draw"); }}
                    style={{ width:28, height:24, padding:1, background:"none", border:"1px solid #39ff1430", borderRadius:2, cursor:"pointer" }}
                  />
                  <input
                    value={color}
                    onChange={e => { setColor(e.target.value); setTool("draw"); }}
                    style={{ ...S_INPUT, width:72, fontSize:10, padding:"2px 5px" }}
                    placeholder="#rrggbb"
                  />
                  <div style={{ width:20, height:20, background: color || "transparent", border:"1px solid #39ff1430", borderRadius:2 }} />
                </div>
              </div>

              <div style={{ display:"flex", flexDirection:"column", gap:5, marginTop:"auto" }}>
                <div style={{ display:"flex", gap:4 }}>
                  <button onClick={() => setPixels(EMPTY_ICON())} style={{ ...btn("#550000"), fontSize:10, flex:1 }}>Clear</button>
                  <button onClick={() => { const id = iconId + "_copy"; onSave(id, pixels.map(r => [...r])); setIconId(id); }} style={{ ...btn("#1a1f2e"), fontSize:10, flex:1 }}>Clone</button>
                </div>
                <button onClick={() => onSave(iconId, pixels.map(r => [...r]))} style={{ ...btn("#39ff14", "#000"), fontSize:12, padding:"8px" }}>
                  Save Icon
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ textAlign:"center", padding:28, color:"#444", fontSize:12 }}>
            Enter an icon name above and click Create.
          </div>
        )}
      </div>
    </div>
  );
}

// ─── IGM SOURCE PANEL ─────────────────────────────────────────────────────────

function SourcePanel({ project }) {
  const src = useMemo(() => exportToIGM(project), [project]);
  const [copied, setCopied] = useState(false);

  function copy() {
    try { navigator.clipboard.writeText(src); } catch (e) {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const lines = src.split("\n");

  function lineColor(line) {
    if (line.startsWith("//")) return "#555";
    if (line.startsWith("*")) return "#f5a623";
    if (/^(Settings|Resources|Clickables|Buildings|Upgrades|Achievements)/.test(line)) return "#39ff14";
    if (/^\s+(named|visible|hidden)/.test(line)) return "#88ccff";
    if (/^\s+"/.test(line)) return "#ffcc88";
    if (/^\s+(gives|takes|costs)/.test(line)) return "#aaffaa";
    if (/^\s+unlocks/.test(line)) return "#cc88ff";
    return "#e0e0e0";
  }

  return (
    <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column", padding:16, gap:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ color:"#f5a623", fontWeight:"bold", fontSize:13, letterSpacing:".08em" }}>IGM SOURCE</span>
        <button onClick={copy} style={{ ...btn("#2a3040"), fontSize:11 }}>{copied ? "Copied!" : "Copy"}</button>
      </div>
      <div style={{ flex:1, overflow:"auto", background:"#1a1f2e", border:"1px solid #39ff1420", borderRadius:4, padding:14, fontFamily:"'Courier New',monospace", fontSize:11.5, lineHeight:1.65 }}>
        {lines.map((line, i) => (
          <div key={i} style={{ color: lineColor(line), whiteSpace:"pre-wrap", wordBreak:"break-all" }}>
            {line || " "}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── GAME PREVIEW ─────────────────────────────────────────────────────────────

function GamePreview({ project, onClose }) {
  const html = useMemo(() => buildGameHTML(project), [project]);

  function download() {
    try {
      const b = new Blob([html], { type:"text/html" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = (project.meta.name || "game").replace(/\s+/g, "-") + ".html";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {}
  }

  return (
    <div style={{ position:"fixed", inset:0, background:"#000c", zIndex:300, display:"flex", flexDirection:"column" }}>
      <div style={{ background:"#0d0f14", borderBottom:"1px solid #39ff1430", padding:"8px 14px", display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
        <span style={{ color:"#39ff14", fontWeight:"bold", fontSize:13, letterSpacing:".1em" }}>
          PLAYING: {project.meta.name || "Game"}
        </span>
        <span style={{ color:"#555", fontSize:11 }}>Live preview — progress saved in this iframe</span>
        <div style={{ marginLeft:"auto", display:"flex", gap:8 }}>
          <button onClick={download} style={{ ...btn("#2a3040"), fontSize:11 }}>Download HTML</button>
          <button onClick={onClose} style={{ ...btn("#550000"), fontSize:11 }}>Close</button>
        </div>
      </div>
      <iframe
        srcDoc={html}
        sandbox="allow-scripts allow-modals"
        style={{ flex:1, border:"none", width:"100%" }}
        title="Game Preview"
      />
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────

export default function App() {
  const [projects, setProjects] = useState(() => loadProjects());
  const [activeId, setActiveId] = useState(() => loadActiveId());
  const [activeSection, setActiveSection] = useState("Resources");
  const [tab, setTab] = useState("editor");
  const [showIconEd, setShowIconEd] = useState(false);
  const [editIconId, setEditIconId] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [notif, setNotif] = useState(null);

  const bgRef = useRef();
  const importRef = useRef();
  const dragFrom = useRef(null);
  const dragTo = useRef(null);

  const project = activeId ? projects[activeId] : null;

  const resourceIds = useMemo(() => {
    if (!project) return [];
    return project.sections.Resources.map(r => r.identifier || r.name).filter(Boolean);
  }, [project]);

  const buildingIds = useMemo(() => {
    if (!project) return [];
    return project.sections.Buildings.map(r => r.identifier || r.name).filter(Boolean);
  }, [project]);

  const allIds = useMemo(() => {
    if (!project) return [];
    return SECTION_TYPES.flatMap(s => project.sections[s].map(e => e.identifier || e.name)).filter(Boolean);
  }, [project]);

  function persist(proj) {
    setProjects(prev => {
      const next = { ...prev, [proj.id]: proj };
      saveToStorage(next);
      return next;
    });
  }

  function upd(fn) {
    if (!activeId) return;
    setProjects(prev => {
      const updated = fn(JSON.parse(JSON.stringify(prev[activeId])));
      const next = { ...prev, [activeId]: updated };
      saveToStorage(next);
      return next;
    });
  }

  function note(msg, err = false) {
    setNotif({ msg, err });
    setTimeout(() => setNotif(null), 2000);
  }

  function createProject() {
    const p = newProject("New Idle Game " + (Object.keys(projects).length + 1));
    persist(p);
    setActiveId(p.id);
    setTab("editor");
  }

  function deleteProject(id) {
    if (!confirm("Delete this project?")) return;
    setProjects(prev => {
      const next = { ...prev };
      delete next[id];
      saveToStorage(next);
      return next;
    });
    const others = Object.keys(projects).filter(k => k !== id);
    setActiveId(others[0] || null);
  }

  function addEl() {
    upd(p => {
      const _id = genId();
      const el = { _id, identifier: _id.slice(1), name:"", description:"", visible:false };
      return { ...p, sections: { ...p.sections, [activeSection]: [...p.sections[activeSection], el] } };
    });
  }

  function updEl(idx, key, val) {
    upd(p => {
      const arr = [...p.sections[activeSection]];
      arr[idx] = { ...arr[idx], [key]: val };
      if (key === "name" && !arr[idx]._manId) {
        arr[idx].identifier = val.replace(/\s+/g, "").replace(/[^a-zA-Z0-9]/g, "");
      }
      if (key === "identifier") arr[idx]._manId = true;
      return { ...p, sections: { ...p.sections, [activeSection]: arr } };
    });
  }

  function delEl(idx) {
    upd(p => {
      const arr = [...p.sections[activeSection]];
      arr.splice(idx, 1);
      return { ...p, sections: { ...p.sections, [activeSection]: arr } };
    });
  }

  function dupEl(idx) {
    upd(p => {
      const arr = [...p.sections[activeSection]];
      const c = { ...arr[idx], _id: genId(), identifier: (arr[idx].identifier || "") + "Copy" };
      arr.splice(idx + 1, 0, c);
      return { ...p, sections: { ...p.sections, [activeSection]: arr } };
    });
  }

  function moveEl(from, to) {
    if (from === to) return;
    upd(p => {
      const arr = [...p.sections[activeSection]];
      const [el] = arr.splice(from, 1);
      arr.splice(to, 0, el);
      return { ...p, sections: { ...p.sections, [activeSection]: arr } };
    });
  }

  function saveIcon(id, pixels) {
    upd(p => ({ ...p, icons: { ...p.icons, [id]: pixels } }));
    note("Saved: " + id);
  }

  function handleBg(e) {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = ev => {
      upd(p => ({
        ...p,
        backgrounds: [...(p.backgrounds || []), { name: f.name, data: ev.target.result }],
        settings: { ...p.settings, background: ev.target.result }
      }));
      note("Background uploaded!");
    };
    r.readAsDataURL(f);
    e.target.value = "";
  }

  function doExportJSON() {
    if (!project) return;
    const b = new Blob([JSON.stringify(project, null, 2)], { type:"application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = (project.meta.name || "game") + ".json";
    a.click();
  }

  function doImport(e) {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = ev => {
      try {
        const p = JSON.parse(ev.target.result);
        if (!p.id) p.id = Date.now().toString();
        if (!p.sections) p.sections = { Resources:[], Clickables:[], Buildings:[], Upgrades:[], Achievements:[] };
        if (!p.icons) p.icons = {};
        if (!p.backgrounds) p.backgrounds = [];
        persist(p);
        setActiveId(p.id);
        note("Imported!");
      } catch (err) {
        note("Invalid JSON", true);
      }
    };
    r.readAsText(f);
    e.target.value = "";
  }

  function doExportHTML() {
    if (!project) return;
    const html = buildGameHTML(project);
    const b = new Blob([html], { type:"text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = (project.meta.name || "game").replace(/\s+/g, "-") + ".html";
    a.click();
    note("Exported!");
  }

  function doExportIGM() {
    if (!project) return;
    const b = new Blob([exportToIGM(project)], { type:"text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = (project.meta.name || "game") + ".txt";
    a.click();
  }

  function renderCell(f, el, idx) {
    if (f.type === "checkbox") {
      return (
        <input
          type="checkbox"
          checked={!!el[f.key]}
          onChange={e => updEl(idx, f.key, e.target.checked)}
          style={{ accentColor:"#39ff14", width:13, height:13 }}
        />
      );
    }
    if (f.type === "icon") {
      return (
        <div style={{ display:"flex", alignItems:"center", gap:3 }}>
          {el.icon && project.icons && project.icons[el.icon]
            ? <MiniIcon pixels={project.icons[el.icon]} size={14} />
            : <div style={{ width:14, height:14, background:"#1a1f2e", border:"1px solid #39ff1420", flexShrink:0 }} />
          }
          <select value={el.icon || ""} onChange={e => updEl(idx, "icon", e.target.value)} style={{ ...S_INPUT, width:70, fontSize:10, padding:"2px 3px" }}>
            <option value="">none</option>
            {Object.keys(project.icons || {}).map(id => <option key={id} value={id}>{id}</option>)}
          </select>
          <button onClick={() => { setEditIconId(el.icon || null); setShowIconEd(true); }} style={{ ...btn("#1a1f2e"), fontSize:9, padding:"2px 4px" }}>✏️</button>
        </div>
      );
    }
    if (f.type === "cost") {
      return (
        <CostEditor
          value={el[f.key] || ""}
          onChange={v => updEl(idx, f.key, v)}
          resourceIds={[...resourceIds, ...buildingIds]}
          label={f.label}
        />
      );
    }
    if (f.type === "efficiency") {
      return (
        <EfficiencyEditor
          value={el[f.key] || ""}
          onChange={v => updEl(idx, f.key, v)}
          buildingIds={buildingIds}
        />
      );
    }
    if (f.type === "identifier") {
      return (
        <IdentifierEditor
          value={el[f.key] || ""}
          onChange={v => updEl(idx, f.key, v)}
          allIds={allIds}
          label={f.label}
        />
      );
    }
    return (
      <input
        value={el[f.key] ?? ""}
        onChange={e => updEl(idx, f.key, e.target.value)}
        style={{ ...S_INPUT, width:(f.w || 100) - 10, fontSize:11, padding:"3px 5px" }}
        placeholder={f.ph || ""}
      />
    );
  }

  const SIDEBAR = [
    { id:"editor",      icon:"📋", label:"Spreadsheet" },
    { id:"settings",    icon:"⚙️", label:"Settings" },
    { id:"icons",       icon:"🎨", label:"Icons" },
    { id:"backgrounds", icon:"🖼",  label:"Backgrounds" },
    { id:"source",      icon:"📄", label:"IGM Source" },
  ];

  return (
    <div style={{ background:"#0d0f14", color:"#e0e0e0", height:"100vh", fontFamily:"'Courier New',monospace", display:"flex", flexDirection:"column", overflow:"hidden" }}>

      <div style={{ background:"#111520", borderBottom:"1px solid #39ff1428", padding:"6px 12px", display:"flex", alignItems:"center", gap:8, flexShrink:0, minHeight:44 }}>
        <span style={{ color:"#39ff14", fontWeight:"bold", fontSize:13, letterSpacing:".12em" }}>INCREMENTAL</span>
        <span style={{ color:"#39ff1455", fontSize:10, letterSpacing:".06em" }}>GAME EDITOR</span>
        <span style={{ color:"#2a3040", margin:"0 4px" }}>|</span>

        <div style={{ display:"flex", gap:3, flex:1, overflow:"auto", alignItems:"center" }}>
          {Object.values(projects).map(p => (
            <div key={p.id} style={{ display:"flex", alignItems:"center", flexShrink:0 }}>
              <button
                onClick={() => { setActiveId(p.id); setTab("editor"); }}
                style={{ ...btn(p.id === activeId ? "#39ff14" : "#111520"), color: p.id === activeId ? "#000" : "#666", fontSize:10, padding:"3px 9px", border:"1px solid " + (p.id === activeId ? "#39ff14" : "#39ff1420"), borderRight:"none", borderRadius:"3px 0 0 3px" }}
              >
                {p.meta.name || "Unnamed"}
              </button>
              <button
                onClick={() => deleteProject(p.id)}
                style={{ ...btn("#111520"), color:"#333", fontSize:9, padding:"3px 5px", border:"1px solid #39ff1420", borderRadius:"0 3px 3px 0" }}
              >x</button>
            </div>
          ))}
          <button onClick={createProject} style={{ ...btn("#111520"), fontSize:10, padding:"3px 8px", color:"#39ff14", border:"1px solid #39ff1420", marginLeft:2 }}>+ New</button>
        </div>

        <div style={{ display:"flex", gap:4, flexShrink:0, alignItems:"center" }}>
          <input ref={importRef} type="file" accept=".json" onChange={doImport} style={{ display:"none" }} />
          <button onClick={() => importRef.current.click()} style={{ ...btn("#1a1f2e"), border:"1px solid #39ff1420", fontSize:10, color:"#888" }}>Import</button>
          {project && (
            <>
              <button onClick={doExportJSON} style={{ ...btn("#1a1f2e"), border:"1px solid #39ff1420", fontSize:10, color:"#888" }}>JSON</button>
              <button onClick={doExportIGM}  style={{ ...btn("#1a1f2e"), border:"1px solid #39ff1420", fontSize:10, color:"#888" }}>.txt</button>
              <button onClick={doExportHTML} style={{ ...btn("#1a1f2e"), border:"1px solid #39ff1420", fontSize:10, color:"#aaa" }}>HTML</button>
              <button
                onClick={() => setShowPreview(true)}
                style={{ background:"#39ff14", color:"#000", border:"none", borderRadius:3, padding:"5px 14px", cursor:"pointer", fontFamily:"monospace", fontSize:12, fontWeight:"bold" }}
              >
                Play
              </button>
            </>
          )}
        </div>
      </div>

      {notif && (
        <div style={{ position:"fixed", top:50, right:14, zIndex:400, background: notif.err ? "#550000" : "#39ff14", color: notif.err ? "#ffaaaa" : "#000", padding:"5px 14px", borderRadius:3, fontFamily:"monospace", fontSize:11, fontWeight:"bold" }}>
          {notif.msg}
        </div>
      )}

      {!project ? (
        <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:14 }}>
          <div style={{ color:"#39ff14", fontSize:13, letterSpacing:".15em" }}>NO PROJECT OPEN</div>
          <button onClick={createProject} style={{ ...btn("#39ff14", "#000"), fontSize:13, padding:"9px 24px" }}>+ Create New Game</button>
        </div>
      ) : (
        <div style={{ display:"flex", flex:1, overflow:"hidden" }}>
          <div style={{ width:148, background:"#0a0c11", borderRight:"1px solid #39ff1415", display:"flex", flexDirection:"column", flexShrink:0 }}>
            <div style={{ padding:"9px 12px 4px", fontSize:8, color:"#333", letterSpacing:".12em" }}>VIEWS</div>
            {SIDEBAR.map(s => (
              <button key={s.id} onClick={() => setTab(s.id)} style={{ ...btn("transparent"), color: tab === s.id ? "#39ff14" : "#555", textAlign:"left", padding:"7px 12px", fontSize:11, borderRadius:0, borderLeft: tab === s.id ? "2px solid #39ff14" : "2px solid transparent", background: tab === s.id ? "#39ff1406" : "transparent" }}>
                {s.icon} {s.label}
              </button>
            ))}
            <div style={{ borderTop:"1px solid #39ff1412", margin:"6px 0" }} />
            <div style={{ padding:"2px 12px 4px", fontSize:8, color:"#333", letterSpacing:".12em" }}>SECTIONS</div>
            {SECTION_TYPES.map(s => (
              <button key={s} onClick={() => { setActiveSection(s); setTab("editor"); }} style={{ ...btn("transparent"), color: activeSection === s && tab === "editor" ? "#f5a623" : "#444", textAlign:"left", padding:"6px 12px", fontSize:11, borderRadius:0, borderLeft: activeSection === s && tab === "editor" ? "2px solid #f5a623" : "2px solid transparent", background: activeSection === s && tab === "editor" ? "#f5a62306" : "transparent" }}>
                {SECTION_ICON[s]} {s} <span style={{ color:"#2a3040", fontSize:10 }}>({project.sections[s].length})</span>
              </button>
            ))}
            <div style={{ marginTop:"auto", padding:"8px 12px", borderTop:"1px solid #39ff1412", fontSize:8, color:"#2a3040", lineHeight:1.9 }}>
              <div>{Object.values(project.sections).reduce((a, b) => a + b.length, 0)} elements</div>
              <div>{Object.keys(project.icons || {}).length} icons</div>
              <div style={{ color:"#39ff1435" }}>auto-saved</div>
            </div>
          </div>

          <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>

            {tab === "editor" && (
              <div style={{ flex:1, overflow:"auto" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 14px 6px", position:"sticky", top:0, background:"#0d0f14", zIndex:10, borderBottom:"1px solid #39ff1415" }}>
                  <span style={{ color:"#f5a623", fontWeight:"bold", fontSize:12, letterSpacing:".08em" }}>
                    {SECTION_ICON[activeSection]} {activeSection}
                  </span>
                  <button onClick={addEl} style={{ ...btn("#f5a623", "#000"), fontSize:10, padding:"3px 10px" }}>+ Add Row</button>
                  <span style={{ color:"#2a3040", fontSize:9, marginLeft:"auto" }}>drag to reorder</span>
                </div>
                <div style={{ overflowX:"auto", padding:"0 10px 14px" }}>
                  <table style={{ borderCollapse:"collapse", width:"100%", fontSize:11 }}>
                    <thead>
                      <tr>
                        <th style={{ ...S_TH, width:16, padding:"5px 3px" }}></th>
                        <th style={{ ...S_TH, width:50 }}>ACTIONS</th>
                        <th style={{ ...S_TH, width:90 }}>ID</th>
                        {ELEMENT_FIELDS[activeSection].map(f => (
                          <th key={f.key} style={{ ...S_TH, minWidth: f.w }}>{f.label.toUpperCase()}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {project.sections[activeSection].map((el, idx) => (
                        <tr
                          key={el._id || idx}
                          draggable
                          onDragStart={() => { dragFrom.current = idx; }}
                          onDragOver={e => { e.preventDefault(); dragTo.current = idx; }}
                          onDrop={() => { if (dragFrom.current != null) moveEl(dragFrom.current, dragTo.current ?? dragFrom.current); dragFrom.current = null; }}
                          style={{ background: idx % 2 === 0 ? "#ffffff03" : "transparent" }}
                          onMouseEnter={e => e.currentTarget.style.background = "#39ff1408"}
                          onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? "#ffffff03" : "transparent"}
                        >
                          <td style={{ ...S_TD, color:"#2a3040", cursor:"grab", fontSize:14, padding:"3px 2px", userSelect:"none" }}>&#8942;</td>
                          <td style={S_TD}>
                            <div style={{ display:"flex", gap:3 }}>
                              <button onClick={() => delEl(idx)} style={{ ...btn("#550000"), fontSize:9, padding:"2px 5px" }} title="Delete">x</button>
                              <button onClick={() => dupEl(idx)} style={{ ...btn("#1a1f2e"), fontSize:9, padding:"2px 5px" }} title="Duplicate">+</button>
                            </div>
                          </td>
                          <td style={S_TD}>
                            <input
                              value={el.identifier || ""}
                              onChange={e => updEl(idx, "identifier", e.target.value)}
                              style={{ ...S_INPUT, width:82, fontSize:10, color:"#f5a623", padding:"3px 5px" }}
                            />
                          </td>
                          {ELEMENT_FIELDS[activeSection].map(f => (
                            <td key={f.key} style={{ ...S_TD, minWidth: f.w }}>
                              {renderCell(f, el, idx)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {project.sections[activeSection].length === 0 && (
                    <div style={{ padding:28, textAlign:"center", color:"#2a3040", fontSize:11 }}>
                      No {activeSection.toLowerCase()} yet.{" "}
                      <span style={{ color:"#f5a623", cursor:"pointer" }} onClick={addEl}>+ Add first row</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "settings" && (
              <div style={{ flex:1, overflow:"auto", padding:20 }}>
                <div style={{ color:"#f5a623", fontWeight:"bold", fontSize:12, letterSpacing:".08em", marginBottom:18 }}>SETTINGS</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, maxWidth:640 }}>
                  <div>
                    <div style={{ color:"#39ff14", fontSize:9, letterSpacing:".1em", marginBottom:10 }}>METADATA</div>
                    {[
                      { s:"meta", k:"name",    l:"Game Name" },
                      { s:"meta", k:"author",  l:"Author" },
                      { s:"meta", k:"version", l:"Version" },
                      { s:"meta", k:"created", l:"Created" },
                    ].map(f => (
                      <div key={f.k} style={{ marginBottom:10 }}>
                        <label style={{ display:"block", fontSize:9, color:"#555", marginBottom:2, letterSpacing:".06em" }}>{f.l.toUpperCase()}</label>
                        <input value={project[f.s][f.k] || ""} onChange={e => upd(p => ({ ...p, [f.s]: { ...p[f.s], [f.k]: e.target.value } }))} style={{ ...S_INPUT, width:"100%" }} />
                      </div>
                    ))}
                  </div>
                  <div>
                    <div style={{ color:"#39ff14", fontSize:9, letterSpacing:".1em", marginBottom:10 }}>GAME RULES</div>
                    {[
                      { k:"priceIncrease", l:"Price Increase %", ph:"110" },
                      { k:"sellingRefund",  l:"Selling Refund %",  ph:"50" },
                    ].map(f => (
                      <div key={f.k} style={{ marginBottom:10 }}>
                        <label style={{ display:"block", fontSize:9, color:"#555", marginBottom:2 }}>{f.l.toUpperCase()}</label>
                        <input value={project.settings[f.k] || ""} placeholder={f.ph} onChange={e => upd(p => ({ ...p, settings: { ...p.settings, [f.k]: e.target.value } }))} style={{ ...S_INPUT, width:"100%" }} />
                      </div>
                    ))}
                    <div style={{ marginBottom:10 }}>
                      <label style={{ display:"block", fontSize:9, color:"#555", marginBottom:2 }}>TEXT COLOR</label>
                      <div style={{ display:"flex", gap:6 }}>
                        <input value={project.settings.textColor || ""} onChange={e => upd(p => ({ ...p, settings: { ...p.settings, textColor: e.target.value } }))} style={{ ...S_INPUT, flex:1 }} placeholder="#e0e0e0" />
                        <input type="color" value={project.settings.textColor || "#e0e0e0"} onChange={e => upd(p => ({ ...p, settings: { ...p.settings, textColor: e.target.value } }))} style={{ width:34, height:32, padding:2, background:"none", border:"1px solid #39ff1430", borderRadius:2, cursor:"pointer" }} />
                      </div>
                    </div>
                    <div style={{ marginBottom:10 }}>
                      <label style={{ display:"block", fontSize:9, color:"#555", marginBottom:2 }}>BACKGROUND</label>
                      <div style={{ display:"flex", gap:6 }}>
                        <input value={project.settings.background || ""} onChange={e => upd(p => ({ ...p, settings: { ...p.settings, background: e.target.value } }))} style={{ ...S_INPUT, flex:1 }} placeholder="#0d0f14" />
                        <input type="color" value={(project.settings.background || "#0d0f14").startsWith("#") ? (project.settings.background || "#0d0f14") : "#0d0f14"} onChange={e => upd(p => ({ ...p, settings: { ...p.settings, background: e.target.value } }))} style={{ width:34, height:32, padding:2, background:"none", border:"1px solid #39ff1430", borderRadius:2, cursor:"pointer" }} />
                      </div>
                    </div>
                    <div style={{ background:"#1a1f2e", borderRadius:4, border:"1px solid #39ff1415", padding:12, marginTop:8 }}>
                      <div style={{ fontSize:9, color:"#555", marginBottom:6 }}>PREVIEW</div>
                      <div style={{ background: project.settings.background || "#0d0f14", color: project.settings.textColor || "#e0e0e0", padding:10, borderRadius:3, fontFamily:"monospace", fontSize:12 }}>
                        <div style={{ color:"#39ff14", fontSize:14, fontWeight:"bold" }}>{project.meta.name || "My Game"}</div>
                        <div style={{ fontSize:10, opacity:.5 }}>by {project.meta.author || "you"}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "icons" && (
              <div style={{ flex:1, overflow:"auto", padding:18 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                  <span style={{ color:"#f5a623", fontWeight:"bold", fontSize:12, letterSpacing:".08em" }}>ICON LIBRARY</span>
                  <button onClick={() => { setEditIconId(null); setShowIconEd(true); }} style={{ ...btn("#39ff14", "#000"), fontSize:11 }}>+ New Icon</button>
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:10 }}>
                  {Object.keys(project.icons || {}).length === 0 && (
                    <div style={{ color:"#333", fontSize:11 }}>No icons yet. <span style={{ color:"#39ff14", cursor:"pointer" }} onClick={() => { setEditIconId(null); setShowIconEd(true); }}>Create one</span></div>
                  )}
                  {Object.entries(project.icons || {}).map(([id, px]) => (
                    <div
                      key={id}
                      onClick={() => { setEditIconId(id); setShowIconEd(true); }}
                      style={{ background:"#1a1f2e", border:"1px solid #39ff1420", borderRadius:4, padding:9, textAlign:"center", cursor:"pointer", width:88, transition:"border-color .1s" }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = "#39ff1460"}
                      onMouseLeave={e => e.currentTarget.style.borderColor = "#39ff1420"}
                    >
                      <canvas
                        ref={el => {
                          if (!el) return;
                          el.width = 16; el.height = 16;
                          const ctx = el.getContext("2d");
                          ctx.clearRect(0, 0, 16, 16);
                          for (let r = 0; r < 16; r++) {
                            for (let c = 0; c < 16; c++) {
                              if (px[r] && px[r][c]) { ctx.fillStyle = px[r][c]; ctx.fillRect(c, r, 1, 1); }
                            }
                          }
                        }}
                        style={{ imageRendering:"pixelated", width:64, height:64, display:"block", margin:"0 auto 5px", border:"1px solid #39ff1418", background:"repeating-conic-gradient(#1a1a1a 0% 25%,#111 0% 50%) 0 0/8px 8px" }}
                      />
                      <div style={{ fontSize:9, color:"#777", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{id}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "backgrounds" && (
              <div style={{ flex:1, overflow:"auto", padding:18 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                  <span style={{ color:"#f5a623", fontWeight:"bold", fontSize:12, letterSpacing:".08em" }}>BACKGROUNDS</span>
                  <button onClick={() => bgRef.current.click()} style={{ ...btn("#39ff14", "#000"), fontSize:11 }}>Upload Image</button>
                  <input ref={bgRef} type="file" accept="image/*" onChange={handleBg} style={{ display:"none" }} />
                </div>
                <div style={{ maxWidth:380, marginBottom:18 }}>
                  <label style={{ display:"block", fontSize:9, color:"#555", marginBottom:3 }}>BACKGROUND COLOR / URL</label>
                  <div style={{ display:"flex", gap:6 }}>
                    <input value={project.settings.background || ""} onChange={e => upd(p => ({ ...p, settings: { ...p.settings, background: e.target.value } }))} style={{ ...S_INPUT, flex:1 }} placeholder="#0d0f14 or URL" />
                    <input type="color" value={(project.settings.background || "#0d0f14").startsWith("#") ? (project.settings.background || "#0d0f14") : "#0d0f14"} onChange={e => upd(p => ({ ...p, settings: { ...p.settings, background: e.target.value } }))} style={{ width:36, height:34, padding:2, background:"none", border:"1px solid #39ff1430", borderRadius:2, cursor:"pointer" }} />
                  </div>
                </div>
                {(project.backgrounds || []).length > 0 && (
                  <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                    {(project.backgrounds || []).map((bg, i) => (
                      <div
                        key={i}
                        onClick={() => upd(p => ({ ...p, settings: { ...p.settings, background: bg.data } }))}
                        style={{ cursor:"pointer", border: project.settings.background === bg.data ? "2px solid #39ff14" : "2px solid #39ff1420", borderRadius:4, overflow:"hidden" }}
                      >
                        <img src={bg.data} alt={bg.name} style={{ width:100, height:66, objectFit:"cover", display:"block" }} />
                        <div style={{ padding:"3px 5px", fontSize:8, color:"#666", background:"#1a1f2e" }}>{bg.name}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "source" && <SourcePanel project={project} />}

          </div>
        </div>
      )}

      {showIconEd && project && (
        <IconEditor
          icons={project.icons || {}}
          initialId={editIconId}
          onSave={saveIcon}
          onClose={() => setShowIconEd(false)}
        />
      )}

      {showPreview && project && (
        <GamePreview project={project} onClose={() => setShowPreview(false)} />
      )}

    </div>
  );
}
