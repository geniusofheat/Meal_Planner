/* ============================================================
   GROCERY SERVINGS — common serving sizes for each menu item, and
   a way to find which Grocery Menu folder a typed item name belongs to.
   The Grocery Menu folder names are the source of truth.
   ============================================================ */
import { sortedMenu } from './grocery_menu_items.js';

const MENU = sortedMenu();
let CUSTOM = {};
let HIDDEN = [];
export const setCustomMenu = (c, hidden) => { CUSTOM = c || {}; HIDDEN = hidden || []; };
export const QTY_OPTIONS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];

const DEFAULT = ["1 each", "1 lb", "1 package", "1 box", "1 bag", "1 bottle", "1 can", "1 jar"];
const BY_SUB = {
  "Bakery|Bread": ["1 loaf", "1 half loaf", "1 package"],
  "Bakery|Buns and rolls": ["8 buns", "6 buns", "12 rolls", "1 package"],
  "Bakery|Sweets and pastries": ["1 each", "6 count", "1 dozen", "1 box"],
  "Beverages|Soda and water": ["2 liter", "12 oz can", "12 pack", "24 pack", "16.9 oz bottle", "1 gallon"],
  "Beverages|Beer, wine and spirits": ["6 pack", "12 pack", "750 ml bottle", "1 liter", "1 bottle"],
  "Beverages|Coffee and tea": ["12 oz bag", "1 bag", "1 box", "1 can"],
  "Beverages|Juice": ["64 oz bottle", "59 oz carton", "12 oz bottle", "1 gallon"],
  "Beverages|Energy and sports drinks": ["12 oz can", "1 bottle", "4 pack", "12 pack"],
  "Beverages|Mixers and drink mixes": ["1 bottle", "1 liter", "1 canister"],
  "Dairy|Milk and cream": ["1 gallon", "1/2 gallon", "1 quart", "1 pint", "1 carton"],
  "Dairy|Eggs": ["1 dozen", "18 count", "2 dozen"],
  "Dairy|Cheese": ["8 oz", "16 oz", "1 lb", "1 bag"],
  "Dairy|Butter and spreads": ["1 lb", "1 stick", "1 tub"],
  "Dairy|Yogurt and sour cream": ["1 cup", "16 oz tub", "32 oz tub", "4 pack"],
  "Produce|Herbs and aromatics": ["1 bunch", "1 package", "1 each"]
};
const BY_CAT = {
  "Produce": ["1 lb", "1 each", "1 bunch", "1 bag", "1 head"],
  "Meat and fish": ["1 lb", "2 lb", "1 package", "1 each", "1 fillet"],
  "Canned goods": ["1 can", "2 cans", "15 oz can", "1 jar"],
  "Frozen": ["1 bag", "1 box", "1 package", "1 pint"],
  "Pantry": ["1 box", "1 bag", "1 lb", "1 jar", "1 bottle"],
  "Snacks": ["1 bag", "1 box", "1 canister", "1 pack"],
  "Spices and baking": ["1 jar", "1 oz", "1 bag", "1 lb"],
  "Condiments and sauces": ["1 bottle", "1 jar", "1 packet"],
  "Deli": ["1 lb", "1/2 lb", "1 package", "1 container"],
  "Dairy": ["1 each", "1 package", "1 lb"],
  "Bakery": ["1 each", "1 package", "1 dozen"],
  "Beverages": ["1 bottle", "1 can", "1 liter", "1 gallon"]
};

/* the unit only (the Quantity box holds the number): loaf, bun, can, lb, oz, liter ... */
const LIQUID = ["ml", "liter", "fl oz", "pint", "quart", "gallon"];
const MASS = ["g", "kg", "oz", "lb"];
const LIQUID_FOLDERS = ["Beverages", "Dairy|Milk and cream", "Pantry|Oils and shortening", "Condiments and sauces|Dressings and vinegar", "Condiments and sauces|Sauces", "Canned goods|Soups and broths"];
const unitOf = o => o.replace(/^(half\s+)?[\d./]+\s*/i, "").replace(/^half\s+/i, "").replace(/^(?:fl oz|oz|lb|ml|liter)\s+(\w+)$/i, "$1").trim();
export function servingOptions(name, cat, sub) {
  const n = String(name || "").toLowerCase();
  let base;
  if (/\bbread\b|\bloaf\b/.test(n)) base = BY_SUB["Bakery|Bread"];
  else if (/\bbuns?\b|\brolls?\b|\bbagels?\b|\btortillas?\b|english muffin/.test(n)) base = BY_SUB["Bakery|Buns and rolls"];
  else base = BY_SUB[cat + "|" + sub] || BY_CAT[cat] || DEFAULT;
  const liquid = LIQUID_FOLDERS.some(f => (cat + "|" + sub).startsWith(f));
  const out = [];
  base.map(unitOf).concat(liquid ? LIQUID : MASS).forEach(u => { if (u && !out.includes(u)) out.push(u); });
  return out;
}

/* which Grocery Menu folder a typed name belongs to: { cat, sub, name } or null */
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const forms = w => { const f = [w]; if (w.endsWith("ies")) f.push(w.slice(0, -3) + "y"); if (w.endsWith("es")) f.push(w.slice(0, -2)); if (w.endsWith("s")) f.push(w.slice(0, -1)); return f; };
const STOP = new Set(["and", "other", "the", "of", "a", "with"]);
const wordsOf = n => String(n).toLowerCase().replace(/[(),]/g, " ").split(/\s+/).filter(w => w && !STOP.has(w));
const keyForms = n => new Set(wordsOf(n).flatMap(w => forms(w)));
export function findMenu(typed) {
  const t = String(typed || "").trim().toLowerCase();
  if (t.length < 3) return null;
  const all = [];
  const add = (cat, sub, name) => all.push({ cat, sub, name, low: name.toLowerCase(), keys: new Set([...keyForms(sub.split("/").pop()), ...keyForms(cat)]) });
  MENU.forEach(([cat, subs]) => subs.forEach(([sub, items]) => items.filter(n => !HIDDEN.includes(cat + "|" + sub + "|" + n)).forEach(name => add(cat, sub, name))));
  Object.entries(CUSTOM).forEach(([cat, subs]) => Object.entries(subs).forEach(([sub, items]) => items.forEach(name => add(cat, sub, name))));
  const fs = forms(t), tw = wordsOf(t), tset = new Set(tw.flatMap(w => forms(w)));
  const RANK = ["Produce", "Dairy", "Meat and fish", "Bakery", "Deli", "Pantry", "Beverages", "Snacks", "Condiments and sauces", "Spices and baking", "Canned goods", "Frozen"];
  const rk = m => { const k = RANK.indexOf(m.cat); return k < 0 ? 99 : k; };
  /* 1. "white bread": the item (White) plus a word of the folder it sits in (bread) */
  const whole = m => new RegExp("(?<![\\w-])" + esc(m.low) + "(?![\\w-])").test(t);
  let hit = all.filter(m => m.low.length >= 3 && whole(m) && [...m.keys].some(k => tset.has(k))).sort((a, b) => b.low.length - a.low.length || rk(a) - rk(b))[0];
  if (hit) return hit;
  /* 2. the name exactly, or just a folder's word ("milk", "bread"): food folders first, so butter is Dairy, not butter beans */
  const exact = all.filter(m => fs.includes(m.low) || forms(m.low).includes(t)).map(m => [m, 0]);
  const folders = all.filter(m => tw.length && tw.every(w => m.keys.has(w) || forms(w).some(f => m.keys.has(f)))).map(m => [{ cat: m.cat, sub: m.sub, name: typed }, 1]);
  hit = exact.concat(folders).sort((a, b) => rk(a[0]) - rk(b[0]) || b[1] - a[1])[0];
  if (hit) return hit[0];
  /* 4. a word of the typed name inside a menu name, or the other way round */
  const words = fs.map(f => new RegExp("\\b" + esc(f) + "\\b"));
  hit = all.filter(m => words.some(r => r.test(m.low))).sort((a, b) => a.low.length - b.low.length)[0];
  if (hit) return hit;
  return all.filter(m => m.low.length >= 4 && whole(m)).sort((a, b) => b.low.length - a.low.length)[0] || null;
}
