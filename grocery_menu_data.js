/* ============================================================
   GROCERY MENU — pick groceries by category, then choose which
   Shopping List list receives them (users/{uid}/shoppingData/main)
   Saved serving sizes and prices: users/{uid}/groceryMenu/main = { info }
   ============================================================ */
import { auth, db } from './firebase_config.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { sortedMenu } from './grocery_menu_items.js';
import { loadRoot, saveRoot, newId, groceryListFor, waitForUser, fmtPrice } from './shopping_data.js';

const MENU = sortedMenu();               // [[category, [[sub, [items]]]]]
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let info = {};                           // saved serving size / price per item: { Eggs: { serving, price } }
const checked = new Map();               // "Category|Sub|Item" -> { name, category }
const openCats = new Set();
const openSubs = new Set();
let openItem = null;                     // item whose serving / price form is showing
let pickRoot = null;                     // the shopping tree while the chooser is open

const keyOf = (c, s, n) => c + "|" + s + "|" + n;

function render() {
  $("menuPanel").innerHTML = MENU.map(([cat, subs], ci) => {
    const open = openCats.has(cat);
    return `
    <div class="menu-cat">
      <button class="cat-row" onclick="toggleCat(${ci})" aria-expanded="${open}"><span>${esc(cat)}</span><span class="cat-mark">${open ? "[–]" : "[+]"}</span></button>
      ${open ? subs.map(([sub, items], si) => {
        const sk = cat + "|" + sub, sopen = openSubs.has(sk);
        return `
        <div class="sub-cat">
          <button class="sub-row-btn" onclick="toggleSub(${ci},${si})" aria-expanded="${sopen}"><span>${esc(sub)}</span><span class="cat-mark">${sopen ? "[–]" : "[+]"}</span></button>
          ${sopen ? items.map((n, ni) => {
            const inf = info[n], bits = inf ? [inf.serving, inf.price].filter(Boolean).map(esc).join(" · ") : "";
            const editing = openItem === keyOf(cat, sub, n);
            return `
            <div class="opt-row">
              <input type="checkbox" class="opt-check" aria-label="Select ${esc(n)}" ${checked.has(keyOf(cat, sub, n)) ? "checked" : ""} onchange="toggleCheck(${ci},${si},${ni})">
              <button class="opt-name" onclick="pickItem(${ci},${si},${ni})">${esc(n)}</button>
              ${bits && !editing ? `<span class="opt-info">${bits}</span>` : ""}
            </div>
            ${editing ? `
            <div class="opt-form">
              <div class="form-line"><input id="mi_serving" class="text-input" placeholder="Serving size" aria-label="Serving size for ${esc(n)}" value="${inf ? esc(inf.serving || "") : ""}"></div>
              <div class="form-line"><input id="mi_price" class="text-input" placeholder="Price" aria-label="Price for ${esc(n)}" value="${inf && inf.price ? esc(inf.price) : "$"}" inputmode="decimal"><button class="btn-dark" onclick="saveInfo()">Save</button></div>
            </div>` : ""}`;
          }).join("") : ""}
        </div>`;
      }).join("") : ""}
    </div>`;
  }).join("");
  $("saveBtn").textContent = checked.size ? "Save (" + checked.size + ")" : "Save";
}

window.toggleCat = ci => { const c = MENU[ci][0]; openCats.has(c) ? openCats.delete(c) : openCats.add(c); openItem = null; render(); };
window.toggleSub = (ci, si) => { const k = MENU[ci][0] + "|" + MENU[ci][1][si][0]; openSubs.has(k) ? openSubs.delete(k) : openSubs.add(k); openItem = null; render(); };
window.toggleCheck = (ci, si, ni) => {
  const cat = MENU[ci][0], sub = MENU[ci][1][si][0], name = MENU[ci][1][si][1][ni], k = keyOf(cat, sub, name);
  checked.has(k) ? checked.delete(k) : checked.set(k, { name, category: cat });
  $("saveBtn").textContent = checked.size ? "Save (" + checked.size + ")" : "Save";
};
window.pickItem = (ci, si, ni) => {
  const cat = MENU[ci][0], sub = MENU[ci][1][si][0], name = MENU[ci][1][si][1][ni], k = keyOf(cat, sub, name);
  openItem = openItem === k ? null : k;
  render();
};
window.saveInfo = async () => {
  if (!openItem) return;
  const name = openItem.split("|")[2];
  const serving = $("mi_serving").value.trim(), price = fmtPrice($("mi_price").value);
  if (serving || price) info[name] = { serving, price }; else delete info[name];
  openItem = null;
  render();
  try {
    const user = await waitForUser();
    if (user) await setDoc(doc(db, "users", user.uid, "groceryMenu", "main"), { info });
  } catch (e) { console.error(e); }
};

/* ---------- Save: choose where the checked items go ---------- */
function overlay(html) { $("pickBox").innerHTML = html; $("pickOverlay").style.display = "flex"; }
function closeOverlay() { $("pickOverlay").style.display = "none"; }
window.closePick = closeOverlay;

window.saveTap = async function () {
  if (!checked.size) { overlay(`<h3>Nothing checked</h3><p>Check the items you want first, then press Save.</p><button class="pill-outline" onclick="closePick()">OK</button>`); return; }
  overlay(`<h3>Which list would you like to add these items to?</h3><p>Loading your lists...</p>`);
  try { pickRoot = await loadRoot(); } catch (e) { console.error(e); pickRoot = null; }
  if (!pickRoot) { overlay(`<h3>Please sign in</h3><p>Sign in to choose a list for these items.</p><button class="pill-outline" onclick="closePick()">OK</button>`); return; }
  const rows = [];
  (function walk(n, depth) {
    rows.push(`<button class="pick-opt" style="margin-left:${depth * 16}px" onclick="chooseList(${n.id})">${esc(n.name)}</button>`);
    n.children.forEach(c => walk(c, depth + 1));
  })(pickRoot, 0);
  overlay(`<h3>Which list would you like to add these items to?</h3><div class="pick-list">${rows.join("")}</div><button class="pill-outline" onclick="closePick()">Cancel</button>`);
};

function findById(n, id) {
  if (n.id === id) return n;
  for (const c of n.children) { const f = findById(c, id); if (f) return f; }
  return null;
}

window.chooseList = async function (id) {
  const target = findById(pickRoot, id);
  if (!target) return;
  const dest = groceryListFor(target);          // a list called Grocery List: the chosen one, one inside it, or a new one
  let added = 0;
  [...checked.values()].forEach(({ name, category }) => {
    if (dest.items.some(i => i.name.toLowerCase() === name.toLowerCase())) return;
    const inf = info[name] || {};
    dest.items.push({ id: newId(), name, category, checked: false, serving: inf.serving || "", price: fmtPrice(inf.price) });
    added++;
  });
  let ok = true;
  try { ok = await saveRoot(pickRoot); } catch (e) { console.error(e); ok = false; }
  if (!ok) { overlay(`<h3>Could not save</h3><p>Your items were not added. Try again.</p><button class="pill-outline" onclick="closePick()">OK</button>`); return; }
  checked.clear();
  render();
  overlay(`<h3>Added</h3><p>${added} ${added === 1 ? "item was" : "items were"} added to ${esc(dest === target ? target.name : target.name + " › " + dest.name)}.</p>
    <button class="pill-outline" onclick="closePick()">OK</button>`);
};

window.handleBack = function () {
  let account = "";
  try { account = localStorage.getItem("mealplanner_account") || ""; } catch (e) {}
  const user = auth.currentUser;
  window.location.href = (account === "full" || (user && user.isFullVersion)) ? "meal_planner_full.html" : "meal_planner_free.html";
};

/* ---------- start ---------- */
render();
(async () => {
  try {
    const user = await waitForUser();
    if (user) {
      const snap = await getDoc(doc(db, "users", user.uid, "groceryMenu", "main"));
      if (snap.exists()) { info = snap.data().info || {}; render(); }
    }
  } catch (e) { console.error(e); }
})();
