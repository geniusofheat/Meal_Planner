/* ============================================================
   SHOPPING LIST — lists inside lists, any depth.
   A list holds either lists or items. Data: shopping_data.js
   ============================================================ */
import { auth, db } from './firebase_config.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { loadRoot, saveRoot, newNode, newId, priceNumber, money, fmtPrice, waitForUser, ROOT_NAME } from './shopping_data.js';
import { CATEGORY_ORDER, sortedMenu, fullName } from './grocery_menu_items.js';
import { QTY_OPTIONS, servingOptions, findMenu, setCustomMenu } from './grocery_servings.js';

let root = null;          // the whole tree
let path = [];            // ids of the lists opened, from the main list down
let locked = false;
let editMode = false;
let editRef = null;       // the one thing being changed: { kind: "title"|"list"|"item", id, field }
let plusOpen = false;     // the + panel is showing
let plusKind = null;      // null (choosing), "list" or "item"
let loadMsg = "Loading your lists...";
let sel = new Set();      // checked in Edit mode, ready to move: "f12" (folder) / "i34" (item)
let menuOpen = false;     // the Grocery Menu folder is expanded
let glOpen = false;       // the Grocery List folder is expanded (everything starts collapsed)
const glCats = new Set(); // Grocery List subfolders that are expanded
let glAdd = false;        // the Grocery List's Add + card (description, name box, Save)
let glEdit = false;       // the Grocery List's own Edit mode (x beside items, move row)
let glSelId = null;       // the one Grocery List item checked to move up or down
const menuCats = new Set(), menuSubs = new Set();
let menuOpenOrder = [];   // folders in the order they were opened (the last one still open is where Add + adds)
const menuChecked = new Map();   // "Cat|Sub|Item" -> { name, category }
let menuItemOpen = null;  // menu item whose serving / price form is showing
let menuInfo = {};        // saved serving size / price per menu item: { Eggs: { serving, price } }
let menuMsg = "";
let MENU = sortedMenu();
let menuEdit = false;     // the one open menu folder in Edit ("Dairy|Cheese"): delete (x) and rename only
let menuTools = false;    // Edit in the Grocery Menu's count bar: every OPEN folder shows its own Edit and Add +
let menuFolderNames = {}; // folders you renamed: { "Dairy": "Milk stuff", "Dairy|Cheese": "Cheeses" }
let menuAddMode = false;  // the Grocery Menu's Add + mode: a new subfolder, and Add + beside each folder
let menuAdd = null;       // the add question showing in the menu: { cat, sub|null }
let menuRenames = {};     // built-in menu items you renamed: { "Bakery|Bread|White": "Rye" }
let menuHidden = [];      // built-in menu items you deleted: ["Bakery|Bread|Naan"]
let menuRenameKey = null; // the menu item whose name is being changed
let menuCustom = {};      // folders and items the user added to the menu: { Dairy: { Cheese: ["Brie"] } }
/* the built-in menu plus what the user added, sorted the same way ("Other" last) */
function buildMenu() {
  const byName = (a, b) => a === "Other" ? 1 : b === "Other" ? -1 : a.localeCompare(b);
  const out = sortedMenu().map(([c, subs]) => [c, subs.map(([sb, items]) => [sb, items.filter(n => !menuHidden.includes(c + "|" + sb + "|" + n)).map(n => menuRenames[c + "|" + sb + "|" + n] || n).sort((a, b) => a.localeCompare(b))])]);
  Object.entries(menuCustom).forEach(([c, subs]) => {
    let cat = out.find(x => x[0] === c);
    if (!cat) { cat = [c, []]; out.push(cat); }
    Object.entries(subs).forEach(([sb, items]) => {
      let sub = cat[1].find(x => x[0] === sb);
      if (!sub) { sub = [sb, []]; cat[1].push(sub); }
      items.forEach(n => { if (!sub[1].some(x => x.toLowerCase() === n.toLowerCase())) sub[1].push(n); });
      sub[1].sort((a, b) => a.localeCompare(b));
    });
    cat[1].sort((a, b) => byName(a[0], b[0]));
  });
  out.sort((a, b) => a[0].localeCompare(b[0]));
  return out;
}
async function saveMenuDoc() {
  try { const user = await waitForUser(); if (user) await setDoc(doc(db, "users", user.uid, "groceryMenu", "main"), { info: menuInfo, custom: menuCustom, renames: menuRenames, hidden: menuHidden, folders: menuFolderNames }); } catch (e) { console.error(e); }
}
let mv = null;            // the Move pop-up: { path: [ids from the main list] }

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CHECK_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const X_SVG = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';

function nodeAt(k) {
  let n = root;
  for (let i = 0; i < k; i++) {
    const c = n.children.find(x => x.id === path[i]);
    if (!c) { path = path.slice(0, i); return n; }
    n = c;
  }
  return n;
}
const curNode = () => nodeAt(path.length);
const isGL = c => c.kind === "glist" || (!c.kind && c.name.trim().toLowerCase() === "grocery list");
const isItems = c => c.kind === "ilist";                 // an Items folder: a page of individual items
const regularKids = n => n.children.filter(c => c.kind !== "menu" && !isGL(c) && !isItems(c));
const menuNode = n => n.children.find(c => c.kind === "menu");
const glNode = n => n.children.find(isGL);
/* the item lists shown on this page: the folder's own, and its Grocery List's */
const itemArrays = n => [n.items];
const curGL = () => { const n = curNode(); return isGL(n) ? n : glNode(n); };
/* inside the Items folder (or one of its folders) things are not food: no serving size */
function inItemsTree() { let n = root; for (let i = 0; i < path.length; i++) { n = n.children.find(x => x.id === path[i]); if (!n) return false; if (isItems(n)) return true; } return false; }
const allItems = n => itemArrays(n).flat();

async function save() { try { await saveRoot(root); } catch (e) { console.error(e); } }

/* ---------- rendering ---------- */
/* "1 folder - 12 items": the number goes before the word */
function countText(f, n) {
  const parts = [];
  if (f) parts.push(f + (f === 1 ? " folder" : " folders"));
  if (n) parts.push(n + (n === 1 ? " item" : " items"));
  return parts.join(" - ");
}
function rowCount(k) { return countText(k.children.length, allItems(k).length) || "Empty"; }
/* the count row under a folder bar title: always both numbers, "0 folders, 0 items" */
const barFolders = f => f + (f === 1 ? " folder" : " folders");
const barCount = (f, n) => f + (f === 1 ? " folder" : " folders") + ", " + n + (n === 1 ? " item" : " items");
const menuCount = () => barCount(MENU.length, MENU.reduce((t, c) => t + c[1].reduce((u, sb) => u + sb[1].length, 0), 0));

function editBtn(kind, id, field, value, label, cls, shownText) {
  if (editRef && editRef.kind === kind && editRef.id === id && editRef.field === field) {
    return `<input class="text-input edit-in ${cls === "title" ? "title-edit" : ""}" data-kind="${kind}" data-id="${id}" data-field="${field}" placeholder="${label}" aria-label="${label}" value="${esc(field === "price" && !value ? "$" : value)}">`;
  }
  const shown = value ? esc(shownText || value) : `<em>Add ${label.toLowerCase()}</em>`;
  return `<button class="edit-tap ${cls || ""}" data-kind="${kind}" data-id="${id}" data-field="${field}">${shown}</button>`;
}

const optHtml = (list, val, blank) => `<option value="">${blank}</option>` + (val && !list.includes(val) ? [val] : []).concat(list).map(o => `<option value="${esc(o)}" ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("");
const qtyOpts = val => QTY_OPTIONS.map(o => `<option value="${o}" ${o === String(val || "1") ? "selected" : ""}>${o}</option>`).join("");
const qtyOf = i => Math.max(1, parseInt(i.qty, 10) || 1);

/* ed: this item's container is in Edit mode; pick: the Grocery List's move check */
function itemRow(item, ed, pick) {
  const info = [item.qty && item.qty !== "1" ? item.qty + " ×" : "", item.serving, item.price].filter(Boolean).map(esc).join(" ");
  const on = pick ? glSelId === item.id : sel.has("i" + item.id);
  return `
    <div class="row ${item.checked ? "done" : ""}">
      ${ed
        ? `<button class="check-btn sel-btn ${on ? "sel-on" : ""}" onclick="${pick ? `glSelect(${item.id})` : `toggleSel('i${item.id}')`}" aria-pressed="${on}" aria-label="Select ${esc(item.name)} to move"><span class="box">${CHECK_SVG}</span></button>`
        : `<button class="check-btn" onclick="toggleCheck(${item.id})" aria-pressed="${!!item.checked}" aria-label="${item.checked ? "Uncheck " : "Check "}${esc(item.name)}"><span class="box">${CHECK_SVG}</span></button>`}
      <div class="row-text">
        ${ed ? editBtn("item", item.id, "name", item.name, "Item name", "row-name") : `<span class="row-name">${esc(item.name)}</span>`}
        ${!locked
          ? `<div class="edit-fields"><select class="mini-sel qty-sel" aria-label="Quantity of ${esc(item.name)}" onchange="setField(${item.id},'qty',this.value)">${qtyOpts(item.qty)}</select>${inItemsTree() ? "" : `<select class="mini-sel" aria-label="Serving of ${esc(item.name)}" onchange="setField(${item.id},'serving',this.value)">${optHtml(servingOptions(item.name, item.category, item.sub), item.serving || "", "Serving")}</select>`}${editBtn("item", item.id, "price", item.price || "", "Price", "edit-chip", item.price)}</div>`
          : (info ? `<span class="row-info">${info}</span>` : "")}
      </div>
      ${ed ? `<button class="remove-btn" onclick="removeItem(${item.id})" aria-label="Remove ${esc(item.name)}">${X_SVG}</button>` : ""}
    </div>`;
}

/* a folder's own items, in the order the user keeps them (new ones on top; checked ones last) */
function groupedItems(list) {
  const groups = new Map();
  list.forEach(i => { const c = i.category || ""; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(i); });
  const order = [""].concat(CATEGORY_ORDER.filter(c => groups.has(c)), [...groups.keys()].filter(c => c && !CATEGORY_ORDER.includes(c)));
  return order.filter(c => groups.has(c)).map(c => { const l = groups.get(c); return [c, [...l.filter(i => !i.checked), ...l.filter(i => i.checked)]]; });
}

function itemsHtml(node) {
  const ed = editMode && !locked;
  return groupedItems(node.items).map(([c, list]) =>
    `<section class="node">${c ? `<h2 class="group-title cat-title">${esc(c)}</h2>` : ""}<div class="rows">${list.map(i => itemRow(i, ed, false)).join("")}</div></section>`).join("");
}

/* the Grocery List's items: each menu folder (Dairy ...) is a collapsed subfolder, indented */
function glItemsHtml(g) {
  const ed = glEdit && !locked;
  return `<div class="gl-body">${groupedItems(g.items).map(([c, list]) => {
    if (!c) return `<div class="rows">${list.map(i => itemRow(i, ed, true)).join("")}</div>`;
    const open = glCats.has(c);
    return `<div class="sub-cat gl-cat"><div class="sub-head"><button class="sub-row-btn" onclick="glToggleCat(${JSON.stringify(c).replace(/"/g, "&quot;")})" aria-expanded="${open}"><span>${esc(dispCat(c))} - ${list.length}${list.length === 1 ? " item" : " items"}</span><span class="cat-mark">${open ? "[–]" : "[+]"}</span></button></div>
      ${open ? `<div class="rows">${list.map(i => itemRow(i, ed, true)).join("")}</div>` : ""}</div>`;
  }).join("")}</div>`;
}

function listsHtml(node, kids = regularKids(node)) {
  if (!kids.length) return "";
  const editing = editMode && !locked;
  return `<section class="node"><div class="rows">${kids.map(k => `
    <div class="row sub-row">
      ${editing
        ? `<button class="check-btn sel-btn ${sel.has("f" + k.id) ? "sel-on" : ""}" onclick="toggleSel('f${k.id}')" aria-pressed="${sel.has("f" + k.id)}" aria-label="Select ${esc(k.name)} to move"><span class="box">${CHECK_SVG}</span></button>
           <div class="sub-name">${editBtn("list", k.id, "name", k.name, "Folder title", "")}</div><span class="sub-count">${rowCount(k)}</span>
           <button class="remove-btn" onclick="removeList(${k.id})" aria-label="Remove ${esc(k.name)}">${X_SVG}</button>`
        : `<button class="sub-open" onclick="openList(${k.id})"><span class="row-name">${esc(k.name)}</span><span class="row-info">${rowCount(k)}</span><span class="chev" aria-hidden="true">›</span></button>`}
    </div>`).join("")}</div></section>`;
}

/* what the Add + button can add here */
function addKinds(node, isRoot) {
  return isRoot ? ["list"] : ["list", "item"];   // Grocery Menu, Grocery List and Items are pre-installed
}

/* the Setup instructions container: one question, the box and Save */
function setupHtml(node, isRoot) {
  const auto = isRoot && !regularKids(node).length && !node.items.length;   // first folder: nothing to cancel
  const cancel = auto ? "" : `<button class="remove-btn" onclick="plusCancel()" aria-label="Cancel">${X_SVG}</button>`;
  if (!plusKind) {
    const label = { list: "Folder", item: "Item", menu: "Grocery Menu", gl: "Grocery List", items: "Items" };
    return `<h2 class="setup-title">Setup instructions:</h2><div class="card setup-card">
      <p class="step-t">What would you like to add?</p>
      <div class="step-btns">${addKinds(node, isRoot).map(k => `<button class="pill-sm" onclick="plusPick('${k}')">${label[k]}</button>`).join("")}${cancel}</div></div>`;
  }
  const word = plusKind === "item" ? "item" : "folder";
  return `<h2 class="setup-title">Setup instructions:</h2><div class="card setup-card">
    <p class="step-t">Please type a name for your new ${word} and press save.</p>
    <div class="step-input"><input id="plusName" class="text-input" aria-label="Name of your ${word}" ${plusKind === "item" ? 'oninput="plusNameInput()"' : ""}>
      <button class="btn-dark" onclick="plusConfirm()">Save</button>${cancel}</div>
    ${plusKind === "item" ? `<div class="step-input"><select id="plusQty" class="mini-sel qty-sel" aria-label="Quantity">${qtyOpts("1")}</select>${inItemsTree() ? "" : `<select id="plusServing" class="mini-sel" aria-label="Serving">${optHtml(servingOptions("", "", ""), "", "Serving")}</select>`}<input id="plusPrice" class="text-input small-in" placeholder="Price" aria-label="Price" inputmode="decimal" value="$"></div>` : ""}</div>`;
}

/* ---------- the Grocery Menu and Grocery List folders ---------- */
const dispCat = c => menuFolderNames[c] || c;
const dispSub = (cat, path) => menuFolderNames[cat + "|" + path] || path.split("/").pop();
const folderId = (ci, si) => si < 0 ? MENU[ci][0] : MENU[ci][0] + "|" + MENU[ci][1][si][0];
/* a folder's title: plain, or (when the folder above it is in Edit) a dotted name you can retype */
function folderTitle(cls, label, ci, si, open, toggleJs, renamable) {
  if (!renamable) return `<button class="${cls}" onclick="${toggleJs}" aria-expanded="${open}"><span>${esc(label)}</span><span class="cat-mark">${open ? "[–]" : "[+]"}</span></button>`;
  const inner = menuRenameKey === "F:" + folderId(ci, si)
    ? `<input id="mrName" class="text-input mr-name" value="${esc(label)}" aria-label="Folder name">`
    : `<button class="opt-edit folder-name" onclick="mRenameFolder(${ci},${si})" aria-label="Change the name ${esc(label)}">${esc(label)}</button>`;
  return `<div class="${cls} rename-row">${inner}<button class="mark-btn" onclick="${toggleJs}" aria-expanded="${open}">${open ? "[–]" : "[+]"}</button></div>`;
}

/* the same setup as everywhere else: "What would you like to add?" Folder / Item (never the Grocery Menu) */
function menuSetupHtml() {
  const cancel = `<button class="remove-btn" onclick="mAddCancel()" aria-label="Cancel">${X_SVG}</button>`;
  if (!menuAdd.kind) return `<div class="setup-in"><h2 class="setup-title">Setup instructions:</h2><div class="card setup-card">
    <p class="step-t">What would you like to add?</p>
    <div class="step-btns"><button class="pill-sm" onclick="mAddPick('folder')">Folder</button><button class="pill-sm" onclick="mAddPick('item')">Item</button>${cancel}</div></div></div>`;
  return `<div class="setup-in"><h2 class="setup-title">Setup instructions:</h2><div class="card setup-card">
    <p class="step-t">Please type a name for your new ${menuAdd.kind} and press save.</p>
    <div class="step-input"><input id="maName" class="text-input" aria-label="Name of your ${menuAdd.kind}">
      <button class="btn-dark" onclick="mAddConfirm()">Save</button>${cancel}</div></div></div>`;
}
const mKey = (c, s, n) => c + "|" + s + "|" + n;
const subChecked = (c, s) => [...menuChecked.keys()].filter(k => k.startsWith(c + "|" + s + "|")).length;

/* one folder's grocery rows (checkbox, name, serving and price form) */
function menuItemsHtml(cat, sub, items, ci) {
  return items.map((n, ni) => {
    const inf = menuInfo[n], bits = inf ? [inf.qty && inf.qty !== "1" ? inf.qty + " ×" : "", inf.serving, inf.price].filter(Boolean).map(esc).join(" ") : "";
    const k = mKey(cat, sub, n), editingItem = menuItemOpen === k, si = MENU[ci][1].findIndex(x => x[0] === sub);
    return `<div class="opt-row">
      <input type="checkbox" class="opt-check" aria-label="Select ${esc(n)}" ${menuChecked.has(k) ? "checked" : ""} onchange="mCheck(${ci},${si},${ni})">
      ${menuRenameKey === k
        ? `<input id="mrName" class="text-input mr-name" value="${esc(n)}" aria-label="Name of ${esc(n)}">`
        : menuTools ? `<button class="opt-name opt-edit" onclick="mRename(${ci},${si},${ni})" aria-label="Change the name ${esc(n)}">${esc(n)}</button>`
        : `<button class="opt-name" onclick="mPick(${ci},${si},${ni})">${esc(n)}</button>`}
      ${bits && !editingItem ? `<span class="opt-info">${bits}</span>` : ""}
      ${menuTools ? `<button class="remove-btn" onclick="mDelete(${ci},${si},${ni})" aria-label="Remove ${esc(n)}">${X_SVG}</button>` : ""}
    </div>${editingItem ? `<div class="opt-form">
      <div class="form-line"><select id="mi_qty" class="mini-sel qty-sel" aria-label="Quantity of ${esc(n)}">${qtyOpts(inf && inf.qty)}</select><select id="mi_serving" class="mini-sel" aria-label="Serving of ${esc(n)}">${optHtml(servingOptions(n, cat, sub), inf ? inf.serving || "" : "", "Serving")}</select></div>
      <div class="form-line"><input id="mi_price" class="text-input" placeholder="Price" aria-label="Price for ${esc(n)}" value="${inf && inf.price ? esc(inf.price) : "$"}" inputmode="decimal"><button class="btn-dark" onclick="mSaveInfo()">Save</button></div></div>` : ""}`;
  }).join("");
}

/* a folder inside the menu: its title row (Save and Add + beside it), then its items and the folders inside it */
function menuSubHtml(ci, path) {
  const [cat, subs] = MENU[ci];
  const si = subs.findIndex(x => x[0] === path);
  const items = subs[si][1], sopen = menuSubs.has(cat + "|" + path);
  const kids = subs.map(([n], k) => [n, k]).filter(([n]) => n.startsWith(path + "/") && !n.slice(path.length + 1).includes("/"));
  const save = !menuTools && sopen ? `<button class="pill-sm" id="msave-${ci}-${si}" onclick="mSave(${ci},${si})">${subChecked(cat, path) ? "Save (" + subChecked(cat, path) + ")" : "Save"}</button>` : "";
  return `<div class="sub-cat">
    <div class="sub-head">${folderTitle("sub-row-btn", dispSub(cat, path), ci, si, sopen, `mToggleSub(${ci},${si})`, menuTools)}${save}</div>
    ${menuAdd && menuAdd.cat === cat && menuAdd.sub === path ? menuSetupHtml() : ""}
    ${sopen ? menuItemsHtml(cat, path, items, ci) + kids.map(([n]) => menuSubHtml(ci, n)).join("") : ""}
  </div>`;
}

function menuBodyHtml() {
  return `<div class="menu-cards">${menuAddMode && menuAdd && menuAdd.cat === null ? `<div class="sec-box">${menuSetupHtml()}</div>` : ""}${MENU.map(([cat, subs], ci) => {
    const open = menuCats.has(cat);
    const direct = subs.find(x => x[0] === "");            // items added straight into the category
    const top = subs.filter(([n]) => n && !n.includes("/")).map(([n]) => n);
    const cnt = barCount(top.length, subs.reduce((t, x) => t + x[1].length, 0));
    return `<div class="sec-box fbar menu-cat">
      <div class="sub-head cat-head">${folderTitle("cat-row", dispCat(cat), ci, -1, open, `mToggleCat(${ci})`, menuTools)}${!menuTools && open && direct ? `<button class="pill-sm" id="msave-${ci}-${subs.indexOf(direct)}" onclick="mSave(${ci},${subs.indexOf(direct)})">${subChecked(cat, "") ? "Save (" + subChecked(cat, "") + ")" : "Save"}</button>` : ""}</div>
      <div class="bar-count">${cnt}</div>
      ${menuAdd && menuAdd.cat === cat && menuAdd.sub === null ? menuSetupHtml() : ""}
      ${open ? (direct ? menuItemsHtml(cat, "", direct[1], ci) : "") + top.map(n => menuSubHtml(ci, n)).join("") : ""}
    </div>`;
  }).join("")}</div>`;
}

/* the checkbox left of a folder bar while the page is in Edit */
function folderPick(k) {
  if (!editMode || locked || !k) return "";
  const on = sel.has("f" + k.id);
  return `<button class="check-btn sel-btn ${on ? "sel-on" : ""}" onclick="toggleSel('f${k.id}')" aria-pressed="${on}" aria-label="Select ${esc(k.name)} to move"><span class="box">${CHECK_SVG}</span></button>`;
}

/* the Grocery Menu's own page: Add + and Edit in the count bar, the subfolders below the rule */
function menuPageCount() {
  const on = !locked;
  const btns = !on ? "" : menuTools
    ? `<button class="pill-sm on" onclick="toggleMenuTools()">Edit</button><button class="pill-sm" onclick="menuSaveMode()">Save</button>`
    : menuAddMode
      ? `<button class="pill-sm on" onclick="toggleMenuAdd()">Add +</button><button class="pill-sm" onclick="menuSaveMode()">Save</button>`
      : `<button class="pill-sm" onclick="toggleMenuAdd()">Add +</button><button class="pill-sm" onclick="toggleMenuTools()">Edit</button>`;
  const n = MENU.length;
  return `<div class="sec-box"><div class="sec-head count-head"><h2 class="group-title">${n} ${n === 1 ? "folder" : "folders"}</h2><div class="row-btns">${btns}</div></div></div>`;
}
function menuPageHtml() {
  $("countBar").innerHTML = menuPageCount();
  return `<div class="menu-page">${menuMsg ? `<div class="menu-msg">${esc(menuMsg)}</div>` : ""}<div class="menu-search"><input id="menuSearch" class="text-input" type="search" placeholder="Search the grocery menu" aria-label="Search the grocery menu" value="${esc(menuQuery)}" oninput="menuSearchInput(this.value)"></div><div id="menuBody">${menuShownHtml()}</div></div>`;
}
/* the store folder the Grocery Menu belongs to (its Grocery List lives there) */
const menuStore = () => { const n = curNode(); return n.kind === "menu" ? nodeByPath(path.slice(0, -1)) : n; };

/* the Grocery List's own page: the count row with Add/Edit under it, then the items */
function glPageHtml(g) {
  const ed = glEdit && !locked;
  const n = g.items.length;
  const btns = locked ? "" : ed
    ? `<button class="pill-sm blue act" onclick="toggleGLEdit()">Done</button><span class="mv-gap"></span><button class="arrow-btn blue" onclick="glMove(-1)" ${glSelId ? "" : "disabled"} aria-label="Move up">▲</button><button class="arrow-btn blue" onclick="glMove(1)" ${glSelId ? "" : "disabled"} aria-label="Move down">▼</button>`
    : `<button class="pill-sm ${glAdd ? "on" : ""}" onclick="toggleGLAdd()" aria-label="Add">Add +</button><button class="pill-sm" onclick="toggleGLEdit()">Edit</button>`;
  const add = glAdd && !locked && !ed ? `<div class="setup-in"><div class="gl-add"><p class="gl-desc">You can add items to the grocery list by selecting them in the grocery menu or filling out the information in the box below.</p><div class="step-input gl-add-in"><input id="glName" class="text-input" aria-label="Name of your item"><button class="btn-dark" onclick="glAddSave()">Save</button><button class="remove-btn" onclick="toggleGLAdd()" aria-label="Cancel">${X_SVG}</button></div></div></div>` : "";
  $("countBar").innerHTML = `<div class="sec-box"><div class="sec-head count-head"><h2 class="group-title">${n} ${n === 1 ? "item" : "items"}</h2><div class="row-btns">${btns}</div></div>${add}</div>`;
  return n ? `<div class="sec-box">${glItemsHtml(g)}</div>` : "";
}

/* the bar of a folder that is being created: a message, then the name box with Save beside it */
function newFolderBarHtml() {
  return `<div class="sec-box fbar new-bar"><p class="bar-msg">Type a name for your new folder into the box below.</p><div class="step-input"><input id="plusName" class="text-input" aria-label="Name of your new folder"><button class="btn-dark" onclick="plusConfirm()">Save</button><button class="remove-btn" onclick="plusCancel()" aria-label="Cancel">${X_SVG}</button></div></div>`;
}

/* one folder bar: the title (tap to open) with the count row under a rule */
function folderBarHtml(c) {
  const editing = editMode && !locked;
  const isMenu = c.kind === "menu", gl = isGL(c) || isItems(c);
  const count = isMenu ? menuCount() : barCount(c.children.length, c.items.length);
  const pick = editing && !isMenu && !gl ? folderPick(c) : "";
  const title = editing && !isMenu && !gl
    ? `<div class="sub-name">${editBtn("list", c.id, "name", c.name, "Folder title", "")}</div>`
    : `<button class="head-title" onclick="openList(${c.id})"><span class="group-title">${esc(isMenu ? "Grocery Menu" : isGL(c) ? "Grocery List" : c.name)}</span><span class="chev" aria-hidden="true">›</span></button>`;
  const x = editing && !isMenu && !gl ? `<button class="remove-btn" onclick="${isMenu ? "removeMenu()" : `removeList(${c.id})`}" aria-label="Remove ${esc(c.name)}">${X_SVG}</button>` : "";
  return `<div class="sec-box fbar"><div class="sec-head count-head"><div class="head-top">${pick}${title}${x}</div><div class="bar-count">${count}</div></div></div>`;
}

/* the title row inside the container: the count on the left, the buttons on the right */
function sectionHead(node, isRoot) {
  let btns = "";
  if (!locked) {
    if (!editMode) btns += `<button class="pill-sm" onclick="plusTap()" aria-label="Add">Add +</button>`;   // in Edit, only the active button shows
    btns += `<button class="pill-sm ${editMode ? "on" : ""}" id="editBtn" onclick="toggleEdit()">Edit</button>`;
  }
  const text = isRoot ? barFolders(node.children.length) : barCount(node.children.length, node.items.length);   // main page: folders only; inside a folder: folders and items
  const hasSel = selFolderIds().size > 0;
  const editBtns = editMode && !locked ? `<button class="pill-sm blue ${mv ? '' : 'act'}" id="editSaveBtn" onclick="toggleEdit()">Save</button><button class="pill-sm blue ${mv ? 'act' : ''}" id="moveBtn" onclick="openMove()">Move${sel.size ? " (" + sel.size + ")" : ""}</button><span class="mv-gap"></span><button class="arrow-btn blue ${mv ? 'act' : ''}" onclick="fMove(-1)" ${hasSel ? "" : "disabled"} aria-label="Move folder up">▲</button><button class="arrow-btn blue ${mv ? 'act' : ''}" onclick="fMove(1)" ${hasSel ? "" : "disabled"} aria-label="Move folder down">▼</button>` : null;
  return `<div class="sec-head count-head"><h2 class="group-title">${text}</h2><div class="row-btns">${editBtns || btns}</div></div>`;
}

/* ingredients sent from a recipe wait here until the user taps the folder they belong in */
const PENDING_KEY = "mealplanner_pending_add";
let pendingAdd = null, pendMsg = "";
function readPending() { try { const p = JSON.parse(localStorage.getItem(PENDING_KEY) || "null"); pendingAdd = Array.isArray(p) && p.length ? p : null; } catch (e) { pendingAdd = null; } }
const ingKey = t => String(t).toLowerCase().split(",")[0].replace(/\(.*?\)/g, " ").replace(/[\d\u00bc-\u00be\u2150-\u215e\/.\-]+/g, " ").replace(/\s+/g, " ").trim();
function applyPending(g) {
  let added = 0, dups = 0;
  pendingAdd.forEach(n => {
    if (g.items.some(i => ingKey(i.name) === ingKey(n))) { dups++; return; }
    g.items.unshift({ id: newId(), name: n, category: "", checked: false, serving: "", price: "" });
    added++;
  });
  pendMsg = "Added " + added + (added === 1 ? " ingredient" : " ingredients") + " to your Grocery List." + (dups ? " " + dups + " already there." : "");
  pendingAdd = null; localStorage.removeItem(PENDING_KEY);
  save();
}
function pendingBannerHtml() {
  return pendMsg && path.length === 0 ? `<div class="sec-box pending-box done"><p class="pending-msg">${esc(pendMsg)}</p></div>` : "";
}

/* a folder's page: one bar per folder (Grocery Menu, Grocery List and ordinary folders), then its own items */
function sectionsHtml(node, isRoot) {
  const banner = pendingBannerHtml();
  return banner + sectionsInner(node, isRoot);
}
function sectionsInner(node, isRoot) {
  if (node.kind === "menu") return menuPageHtml();
  if (isGL(node)) return glPageHtml(node);
  const newBar = plusOpen && !locked && plusKind === "list";   // a new folder: its bar appears right away, with the name box inside
  const setup = plusOpen && !locked && !newBar ? `<div class="setup-in">${setupHtml(node, isRoot)}</div>` : "";
  $("countBar").innerHTML = `<div class="sec-box">${sectionHead(node, isRoot)}${setup}</div>`;
  const kids = node.children;
  let html = "", placed = !newBar;
  kids.forEach(c => {
    if (!placed && !c.kind) { html += newFolderBarHtml(); placed = true; }
    html += folderBarHtml(c);
  });
  if (!placed) html += newFolderBarHtml();
  if (node.items.length) html += `<div class="sec-box">${itemsHtml(node)}</div>`;
  return html;
}

function render() {
  if (!root) {
    $("grocery-list").innerHTML = `<div class="card empty-card"><p>${esc(loadMsg)}</p></div>`;
    return;
  }
  const node = curNode();
  const isRoot = path.length === 0;
  const editing = editMode && !locked;
  setPageLabel(isRoot ? "Tool Name" : "Folder Name");
  setBackLabel("backBtn", isRoot ? toolsName() : nodeAt(path.length - 1).name);

  $("titleSlot").innerHTML = `<h1 id="pageTitle">${editing && !isRoot ? editBtn("title", node.id, "name", node.name, "Folder title", "title") : esc(node.name)}</h1>`;
  /* the total belongs only to a folder that holds items, and adds only its own items */
  const shown = allItems(node);
  const hasCost = shown.length > 0 && node.kind !== "menu";
  $("totalCost").textContent = "Total Cost " + money(shown.filter(i => i.checked).reduce((t, i) => t + priceNumber(i.price) * qtyOf(i), 0));
  $("totalCost").classList.toggle("hidden", !hasCost);
  document.querySelector(".lists-row").classList.toggle("hidden", !hasCost);
  $("helpBtn").classList.toggle("hidden", !isRoot);
  const lk = $("lockBtn");                       /* Lock sits on the title row, far right, only where there are items */
  lk.classList.toggle("hidden", !shown.length || editMode);
  lk.classList.toggle("on", locked);
  setLockBtn(lk, locked);
  lk.setAttribute("aria-pressed", locked);
  /* the description under the title: the main page's, or the Grocery Menu page's */
  const MAIN_HELP = "Your shopping list comes with three folders. Open the Grocery Menu to pick foods, the Grocery List to see what you plan to buy, and Items for everything that is not food.";
  const MENU_HELP = "Browse the menu and put a check in the box beside the items you want to send to the grocery list. Then use the grocery list to check items off as you shop.";
  const FOLDER_HELP = "Press the add button to add a folder or an item.";
  const GL_HELP = "This module keeps the food and grocery items you plan to buy, so you can add them and check them off as you shop.";
  const ITEMS_HELP = "This folder keeps items that are not food, such as clothes, toys, boxed products, and so on. Press the add button to add store folders or items.";
  const pageHelp = node.kind === "menu" ? MENU_HELP : isGL(node) ? GL_HELP : isItems(node) ? ITEMS_HELP : isRoot ? MAIN_HELP : FOLDER_HELP;
  $("startHelpText").textContent = pageHelp;
  $("startHelp").classList.toggle("hidden", !pageHelp);
  const done = shown.filter(i => i.checked).length;
  $("progressFill").style.width = (shown.length ? Math.round(done / shown.length * 100) : 0) + "%";

  $("bottomRow").classList.toggle("hidden", !shown.length);

  $("grocery-list").innerHTML = sectionsHtml(node, isRoot);

  renderCrumbs();
  const inp = plusOpen && plusKind ? $("plusName") : (menuAdd ? $("maName") : null);
  if (inp) inp.focus();
}

function renderCrumbs() {
  const box = $("crumbs");
  if (!path.length) { box.classList.add("hidden"); return; }
  let html = `<button onclick="openPath(0)">${esc(ROOT_NAME)}</button>`;
  path.forEach((id, k) => {
    const n = nodeAt(k + 1);
    html += `<span class="sep">›</span>` + (k === path.length - 1 ? `<span class="here">${esc(n.name)}</span>` : `<button onclick="openPath(${k + 1})">${esc(n.name)}</button>`);
  });
  box.innerHTML = html;
  box.classList.remove("hidden");
}

/* ---------- navigation ---------- */
function go(newPath) { commitPending(); locked = false; sel = new Set(); menuOpen = false; glOpen = false; glAdd = false; glCats.clear(); glEdit = false; glSelId = null; menuEdit = false; menuTools = false; menuAddMode = false; menuAdd = null; menuCats.clear(); menuSubs.clear(); menuOpenOrder = []; menuChecked.clear(); menuMsg = ""; menuItemOpen = null; pendMsg = ""; path = newPath; plusOpen = false; plusKind = null; editRef = null; render(); window.scrollTo(0, 0); }
window.openList = id => { if (!locked) go(path.concat([id])); };
window.openPath = k => go(path.slice(0, k));

window.handleBack = function () {
  if (path.length) { go(path.slice(0, -1)); return; }
  let account = "";
  try { account = localStorage.getItem("mealplanner_account") || ""; } catch (e) {}
  const user = auth.currentUser;
  window.location.href = (account === "full" || (user && user.isFullVersion)) ? "meal_planner_full.html" : "meal_planner_free.html";
};

/* ---------- the + button ---------- */
window.plusTap = function () {
  const node = curNode(), kinds = addKinds(node, path.length === 0);
  plusOpen = true; plusKind = kinds.length === 1 ? kinds[0] : null;
  render();
};
window.plusPick = async function (k) {
  if (k === "menu" || k === "gl" || k === "items") {
    const node = curNode();
    if (k === "menu" && !menuNode(node)) { const m = newNode("Grocery Menu"); m.kind = "menu"; node.children.unshift(m); }
    if (k === "items" && !node.children.some(isItems)) { const it = newNode("Items"); it.kind = "ilist"; node.children.unshift(it); }
    if (k === "gl" && !glNode(node)) { const g = newNode("Grocery List"); g.kind = "glist"; node.children.unshift(g); }
    plusOpen = false; plusKind = null; menuOpen = false;
    render(); await save(); return;
  }
  plusOpen = true; plusKind = k; render();
};
window.plusCancel = () => { plusOpen = false; plusKind = null; render(); };
/* while typing an item name, the serving list follows the menu folder it belongs to */
window.plusNameInput = () => {
  const m = findMenu($("plusName").value), sv = $("plusServing");
  if (sv) sv.innerHTML = optHtml(m ? servingOptions(m.name, m.cat, m.sub) : servingOptions("", "", ""), "", "Serving");
};
window.plusConfirm = async function () {
  const name = ($("plusName") || {}).value ? $("plusName").value.trim() : "";
  if (!name) return;
  const node = curNode();
  if (plusKind === "list") {
    const at = node.children.findIndex(c => !c.kind);
    const made = newNode(name);
    if (!made.kind && name.toLowerCase() === "grocery list") made.kind = "folder";   // a folder the user named Grocery List stays an ordinary folder
    node.children.splice(at < 0 ? node.children.length : at, 0, made);
  }
  else {
    const m = findMenu(name);      // the Grocery Menu folder names are the source of truth
    node.items.unshift({ id: newId(), name, category: m ? m.cat : "", sub: m ? m.sub : "", checked: false, qty: $("plusQty").value || "1", serving: ($("plusServing") || {}).value || "", price: fmtPrice($("plusPrice").value) });
  }
  plusOpen = false; plusKind = null;
  render();
  await save();
};
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "glName") { e.preventDefault(); window.glAddSave(); } });
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.closest && (e.target.closest(".setup-card") || e.target.closest(".new-bar")) && e.target.tagName === "INPUT") { e.preventDefault(); e.target.id === "maName" ? window.mAddConfirm() : window.plusConfirm(); }
});

/* ---------- items ---------- */
window.toggleCheck = async id => {
  const it = allItems(curNode()).find(i => i.id === id);
  if (it) { it.checked = !it.checked; render(); await save(); }
};
window.setField = async (id, field, val) => {
  const it = allItems(curNode()).find(i => i.id === id);
  if (it) { it[field] = val; render(); await save(); }
};
window.removeItem = async id => {
  const n = curNode(), g = glNode(n);
  n.items = n.items.filter(i => i.id !== id);
  if (g) g.items = g.items.filter(i => i.id !== id);
  render(); await save();
};
window.clearChecked = async () => {
  const n = curNode(), g = glNode(n);
  n.items = n.items.filter(i => !i.checked);
  if (g) g.items = g.items.filter(i => !i.checked);
  render(); await save();
};
window.removeList = async id => {
  const n = curNode();
  const k = n.children.find(x => x.id === id);
  if (!k) return;
  if ((k.items.length || k.children.length) && !confirm('Remove "' + k.name + '" and everything inside it?')) return;
  n.children = n.children.filter(x => x.id !== id);
  render(); await save();
};

/* ---------- Move (Edit mode: check folders and items, press Move, pick the folder, Save) ---------- */
window.toggleSel = key => { if (sel.has(key)) sel.delete(key); else sel.add(key); render(); };

function nodeByPath(p) {
  let n = root;
  for (const id of p) { const c = n.children.find(x => x.id === id); if (!c) break; n = c; }
  return n;
}
const selFolderIds = () => new Set([...sel].filter(k => k[0] === "f").map(k => Number(k.slice(1))));

window.openMove = function () {
  if (!sel.size) { alert("Check the folders or items you want to move first."); return; }
  mv = { path: [], msg: "" };
  paintMove();
  $("moveOverlay").style.display = "flex"; setMoveActive(true);
};
function paintMove() {
  const here = nodeByPath(mv.path);
  const skip = selFolderIds();
  const names = [root].concat(mv.path.map((id, i) => nodeByPath(mv.path.slice(0, i + 1))));
  $("moveCrumbs").innerHTML = names.map(n => esc(n.name)).join(" › ");
  const kids = here.children.filter(c => !skip.has(c.id) && c.kind !== "menu");
  $("moveList").innerHTML = kids.length
    ? kids.map(c => `<button class="move-row" onclick="mvOpen(${c.id})"><span>${esc(c.name)}</span><span class="chev" aria-hidden="true">›</span></button>`).join("")
    : `<p class="move-none">No folders inside ${esc(here.name)}.</p>`;
  $("moveUp").classList.toggle("hidden", !mv.path.length);
  $("moveMsg").textContent = mv.msg || "";
  $("moveSave").textContent = "Save here: " + here.name;
}
window.mvOpen = id => { mv.path.push(id); mv.msg = ""; paintMove(); };
window.mvUp = () => { mv.path.pop(); mv.msg = ""; paintMove(); };
window.mvCancel = () => { mv = null; $("moveOverlay").style.display = "none"; setMoveActive(false); };
function setMoveActive(on) { const m = document.getElementById('moveBtn'), v = document.getElementById("editSaveBtn"); if (m) m.classList.toggle('act', on); if (v) v.classList.toggle('act', !on); document.querySelectorAll('.count-head .arrow-btn').forEach((a) => a.classList.toggle('act', on)); }
window.mvSave = async function () {
  const dest = nodeByPath(mv.path), src = curNode();
  const items = allItems(src).filter(i => sel.has("i" + i.id));
  const folders = src.children.filter(c => sel.has("f" + c.id) && !c.kind);
  if (dest === src) { mv.msg = "Pick a different folder."; paintMove(); return; }
  if (items.length && dest === root) { mv.msg = "Items go inside a folder. Open a folder first."; paintMove(); return; }
  itemArrays(src).forEach(a => { for (let k = a.length - 1; k >= 0; k--) if (items.includes(a[k])) a.splice(k, 1); });
  src.children = src.children.filter(c => !folders.includes(c));
  dest.items.unshift(...items);
  dest.children.unshift(...folders);
  sel = new Set();
  mvCancel();
  render();
  await save();
};

/* ---------- Grocery Menu folder ---------- */
window.toggleMenu = () => { const m = menuNode(curNode()); if (!locked && m) go(path.concat([m.id])); };   // the Grocery Menu opens as its own page
window.toggleMenuEdit = (ci, si) => {            // Edit beside an open folder: only that folder's items
  const key = MENU[ci][0] + "|" + (si < 0 ? "" : MENU[ci][1][si][0]);
  menuEdit = menuEdit === key ? false : key; menuAddMode = false; menuAdd = null; menuRenameKey = null; menuItemOpen = null; render();
};
/* Add +: the menu opens, asks for a new subfolder name, and every folder gets its own Add + */
window.toggleMenuTools = () => {                 // count bar Edit: open folders get their own Edit and Add +
  menuTools = !menuTools; menuAddMode = false; menuAdd = null; menuEdit = false; menuRenameKey = null; menuItemOpen = null; render();
};
window.mRenameFolder = (ci, si) => { menuRenameKey = "F:" + folderId(ci, si); render(); const i = $("mrName"); if (i) { i.focus(); i.select(); } };
window.toggleMenuAdd = () => {
  menuAddMode = !menuAddMode; menuTools = false; menuEdit = false; menuRenameKey = null; menuItemOpen = null;
  /* Add + adds to the folder that is open; with no folder open it adds a new folder to the menu */
  const t = menuAddMode ? menuTarget() : null;
  menuAdd = menuAddMode ? (t ? { cat: t.cat, sub: t.sub, kind: null } : { cat: null, sub: null, kind: "folder" }) : null;
  render();
  const box = document.querySelector(".menu-page .setup-in"); if (box) box.scrollIntoView({ block: "center" });
};
/* the open folder Add + works on: the one opened last that is still showing */
function menuTarget() {
  const shown = id => {
    const [cat, path] = id.split("|");
    if (path === undefined) return menuCats.has(cat);
    if (!menuCats.has(cat)) return false;
    const parts = path.split("/");
    return parts.every((_, k) => menuSubs.has(cat + "|" + parts.slice(0, k + 1).join("/")));
  };
  for (let k = menuOpenOrder.length - 1; k >= 0; k--) {
    const id = menuOpenOrder[k];
    if (!shown(id)) continue;
    const [cat, path] = id.split("|");
    return { cat, sub: path === undefined ? null : path };
  }
  return null;
}
window.menuSaveMode = () => { menuEdit = false; menuTools = false; menuAddMode = false; menuAdd = null; menuRenameKey = null; render(); };
window.mAddTap = (ci, si) => {
  menuAdd = { cat: MENU[ci][0], sub: si < 0 ? null : MENU[ci][1][si][0], kind: null };
  menuCats.add(MENU[ci][0]); menuItemOpen = null; render();
};
window.mAddPick = k => { menuAdd.kind = k; render(); };
/* Edit: tap an item's name to change it */
window.mRename = (ci, si, ni) => { menuRenameKey = mKey(MENU[ci][0], MENU[ci][1][si][0], MENU[ci][1][si][1][ni]); menuItemOpen = null; render(); const i = $("mrName"); if (i) { i.focus(); i.select(); } };
async function mRenameApply() {
  const key = menuRenameKey; menuRenameKey = null;
  const inp = $("mrName"); if (!key || !inp) { render(); return; }
  if (key.startsWith("F:")) {                         // a folder's new name (its place in the menu does not change)
    const id = key.slice(2), orig = id.includes("|") ? id.split("|")[1].split("/").pop() : id;
    const nm = inp.value.trim().replace(/\|/g, "-");
    if (!nm || nm === (menuFolderNames[id] || orig)) { render(); return; }
    if (nm === orig) delete menuFolderNames[id]; else menuFolderNames[id] = nm;
    render(); await saveMenuDoc(); return;
  }
  const [cat, sub, old] = key.split("|");
  const name = inp.value.trim().replace(/[\/|]/g, "-");
  const folder = (MENU.find(x => x[0] === cat) || [0, []])[1].find(x => x[0] === sub);
  if (!name || name === old || (folder && folder[1].some(x => x.toLowerCase() === name.toLowerCase()))) { render(); return; }
  const mine = menuCustom[cat] && menuCustom[cat][sub];
  if (mine && mine.includes(old)) mine[mine.indexOf(old)] = name;
  else {
    const orig = Object.keys(menuRenames).find(k => k.startsWith(cat + "|" + sub + "|") && menuRenames[k] === old) || key;
    menuRenames[orig] = name;
  }
  if (menuInfo[old]) { menuInfo[name] = menuInfo[old]; delete menuInfo[old]; }
  menuChecked.delete(key);
  setCustomMenu(menuCustom, menuHidden); MENU = buildMenu();
  render(); await saveMenuDoc();
}
window.mDelete = async (ci, si, ni) => {
  const cat = MENU[ci][0], sub = MENU[ci][1][si][0], name = MENU[ci][1][si][1][ni];
  const mine = menuCustom[cat] && menuCustom[cat][sub];
  if (mine && mine.includes(name)) mine.splice(mine.indexOf(name), 1);
  else {
    const orig = Object.keys(menuRenames).find(k => k.startsWith(cat + "|" + sub + "|") && menuRenames[k] === name) || mKey(cat, sub, name);
    delete menuRenames[orig];
    if (!menuHidden.includes(orig)) menuHidden.push(orig);
  }
  delete menuInfo[name]; menuChecked.delete(mKey(cat, sub, name)); menuRenameKey = null; menuItemOpen = null;
  setCustomMenu(menuCustom, menuHidden); MENU = buildMenu();
  render(); await saveMenuDoc();
};
document.addEventListener("focusout", e => { if (e.target.id === "mrName") mRenameApply(); });
document.addEventListener("keydown", e => { if (e.target.id === "mrName") { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } if (e.key === "Escape") { menuRenameKey = null; render(); } } });
window.mAddCancel = () => { menuAddMode = false; menuAdd = null; render(); };
window.__oldAddCancel = () => { if (menuAdd && menuAdd.cat === null) menuAddMode = false; menuAdd = menuAddMode && !(menuAdd && menuAdd.cat === null) ? { cat: null, sub: null, kind: "folder" } : null; render(); };
window.mAddConfirm = async () => {
  const name = ($("maName") || {}).value ? $("maName").value.trim().replace(/[\/|]/g, "-") : "";
  if (!name || !menuAdd || !menuAdd.kind) return;
  const { cat, sub, kind } = menuAdd;
  if (cat === null) {                                    // a new subfolder of the Grocery Menu itself
    menuCustom[name] = menuCustom[name] || {};
    menuCats.add(name); menuOpenOrder.push(name);
    setCustomMenu(menuCustom, menuHidden); MENU = buildMenu();
    menuAdd = { cat: null, sub: null, kind: "folder" }; render(); await saveMenuDoc(); return;
  }
  const c = menuCustom[cat] = menuCustom[cat] || {};
  if (kind === "folder") {
    const path = sub ? sub + "/" + name : name;
    c[path] = c[path] || [];
    menuSubs.add(cat + "|" + path); menuOpenOrder.push(cat + "|" + path);
    for (let at = path.lastIndexOf("/"); at > 0; at = path.lastIndexOf("/", at - 1)) menuSubs.add(cat + "|" + path.slice(0, at));
  } else {
    (c[sub || ""] = c[sub || ""] || []).push(name);
    if (sub) menuSubs.add(cat + "|" + sub);
  }
  setCustomMenu(menuCustom, menuHidden); MENU = buildMenu();
  menuAddMode = false; menuAdd = null; render(); await saveMenuDoc();
};
window.toggleGL = () => { if (locked) return; glOpen = !glOpen; if (!glOpen) { glAdd = false; glEdit = false; glSelId = null; } render(); };
window.glToggleCat = c => { if (locked) return; glCats.has(c) ? glCats.delete(c) : glCats.add(c); render(); };
window.toggleGLAdd = () => { if (locked) return; glAdd = !glAdd; if (glAdd) { glOpen = true; glEdit = false; glSelId = null; } render(); const i = $("glName"); if (i) i.focus(); };
window.glAddSave = async () => {
  const inp = $("glName"), name = inp ? inp.value.trim() : "";
  if (!name) { if (inp) inp.focus(); return; }
  const g = curGL(); if (!g) return;
  const m = findMenu(name);      // the Grocery Menu folder names are the source of truth
  g.items.unshift({ id: newId(), name, category: m ? m.cat : "", sub: m ? m.sub : "", checked: false, qty: "1", serving: "", price: "" });
  glAdd = false; render(); await save();
};
window.toggleGLEdit = () => { commitPending(); glAdd = false; glEdit = !glEdit; glSelId = null; if (glEdit) glOpen = true; editRef = null; render(); };
window.glSelect = id => { glSelId = glSelId === id ? null : id; render(); };
/* move the checked Grocery List item one step up or down inside its folder */
window.glMove = async dir => {
  const g = curGL(), it = g && g.items.find(i => i.id === glSelId);
  if (!it) return;
  const group = groupedItems(g.items).find(([c]) => c === (it.category || ""))[1];
  const at = group.indexOf(it), to = at + dir;
  if (to < 0 || to >= group.length) return;
  [group[at], group[to]] = [group[to], group[at]];
  const slots = g.items.map((x, k) => (x.category || "") === (it.category || "") ? k : -1).filter(k => k >= 0);
  slots.forEach((k, j) => { g.items[k] = group[j]; });
  render(); await save();
};
window.mToggleCat = ci => { if (locked) return; const c = MENU[ci][0]; if (menuEdit && menuEdit.startsWith(c + "|")) menuEdit = false; if (menuCats.has(c)) { menuCats.delete(c); menuOpenOrder = menuOpenOrder.filter(x => x !== c); } else { menuCats.add(c); menuOpenOrder.push(c); } menuItemOpen = null; render(); };
window.mToggleSub = (ci, si) => { if (locked) return; const k = MENU[ci][0] + "|" + MENU[ci][1][si][0]; if (menuEdit === k) menuEdit = false; if (menuSubs.has(k)) { menuSubs.delete(k); menuOpenOrder = menuOpenOrder.filter(x => x !== k); } else { menuSubs.add(k); menuOpenOrder.push(k); } menuItemOpen = null; render(); };
window.mCheck = (ci, si, ni) => {
  const cat = MENU[ci][0], sub = MENU[ci][1][si][0], name = MENU[ci][1][si][1][ni], k = mKey(cat, sub, name);
  menuChecked.has(k) ? menuChecked.delete(k) : menuChecked.set(k, { name, category: cat });
  const b = $("msave-" + ci + "-" + si), c = subChecked(cat, sub); if (b) b.textContent = c ? "Save (" + c + ")" : "Save";
};
window.mPick = (ci, si, ni) => {
  const k = mKey(MENU[ci][0], MENU[ci][1][si][0], MENU[ci][1][si][1][ni]);
  menuItemOpen = menuItemOpen === k ? null : k; render();
};
window.mSaveInfo = async () => {
  if (!menuItemOpen) return;
  const name = menuItemOpen.split("|")[2];
  const qty = $("mi_qty").value || "1", serving = $("mi_serving").value, price = fmtPrice($("mi_price").value);
  if (serving || price || qty !== "1") menuInfo[name] = { qty, serving, price }; else delete menuInfo[name];
  menuItemOpen = null; render();
  await saveMenuDoc();
};
/* Save beside an open subfolder: only that subfolder's checked groceries go to the Grocery List */
window.mSave = async (ci, si) => {
  const cat = MENU[ci][0], sub = MENU[ci][1][si][0];
  const picked = [...menuChecked.entries()].filter(([k]) => k.startsWith(cat + "|" + sub + "|"));
  if (!picked.length) { menuMsg = "Check the groceries you want in " + sub + ", then press Save."; render(); return; }
  await sendPicked(picked);
};
/* sends checked menu items to the Grocery List (the folder the menu sits in) */
async function sendPicked(picked) {
  const node = menuStore();
  let g = glNode(node);
  if (!g) { g = newNode("Grocery List"); g.kind = "glist"; node.children.push(g); }
  let added = 0;
  picked.forEach(([k, { name, category }]) => {
    const sub = k.split("|")[1];
    menuChecked.delete(k);
    const origKey = Object.keys(menuRenames).find(r => r.startsWith(category + "|" + sub + "|") && menuRenames[r] === name);
    const origName = origKey ? origKey.split("|")[2] : name;
    let full = fullName(category, sub, origName);
    if (origName !== name) full = full === origName ? name : full.replace(new RegExp(origName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), name);            // the folder and the item together: White + Bread = "White bread"
    if (g.items.some(i => i.name.toLowerCase() === full.toLowerCase())) return;
    const inf = menuInfo[name] || {};
    g.items.unshift({ id: newId(), name: full, category, sub, checked: false, qty: inf.qty || "1", serving: inf.serving || "", price: fmtPrice(inf.price) });
    added++;
  });
  menuMsg = added + (added === 1 ? " item was" : " items were") + " added to the Grocery List.";
  render(); await save();
}
/* search: matching groceries from every folder, in one list */
let menuQuery = "";
function menuMatches() {
  const q = menuQuery.trim().toLowerCase(), out = [];
  if (!q) return out;
  MENU.forEach(([cat, subs], ci) => subs.forEach(([sub, items], si) => items.forEach((n, ni) => {
    if ((n + " " + fullName(cat, sub, n) + " " + sub + " " + cat).toLowerCase().includes(q)) out.push({ ci, si, ni, cat, sub, n });
  })));
  return out;
}
function menuFoundHtml() {
  const hits = menuMatches().slice(0, 80);
  if (!hits.length) return `<div class="sec-box"><p class="menu-none">Nothing in the menu matches "${esc(menuQuery.trim())}".</p></div>`;
  const n = hits.filter(h => menuChecked.has(mKey(h.cat, h.sub, h.n))).length;
  return `<div class="sec-box found-box"><div class="found-head"><span class="bar-count">${hits.length} found</span><button class="pill-sm" id="mfound-save" onclick="mSaveFound()">${n ? "Save (" + n + ")" : "Save"}</button></div>${hits.map(h => `<div class="opt-row">
    <input type="checkbox" class="opt-check" aria-label="Select ${esc(h.n)}" ${menuChecked.has(mKey(h.cat, h.sub, h.n)) ? "checked" : ""} onchange="mCheckFound(${h.ci},${h.si},${h.ni})">
    <span class="opt-name">${esc(fullName(h.cat, h.sub, h.n))}</span><span class="opt-info">${esc(dispCat(h.cat))}${h.sub ? " › " + esc(dispSub(h.cat, h.sub)) : ""}</span></div>`).join("")}</div>`;
}
const menuShownHtml = () => menuQuery.trim() ? menuFoundHtml() : menuBodyHtml();
window.menuSearchInput = v => { menuQuery = v; const b = $("menuBody"); if (b) b.innerHTML = menuShownHtml(); };
window.mCheckFound = (ci, si, ni) => {
  window.mCheck(ci, si, ni);
  const n = menuMatches().filter(h => menuChecked.has(mKey(h.cat, h.sub, h.n))).length, b = $("mfound-save");
  if (b) b.textContent = n ? "Save (" + n + ")" : "Save";
};
window.mSaveFound = async () => {
  const keys = new Set(menuMatches().map(h => mKey(h.cat, h.sub, h.n)));
  const picked = [...menuChecked.entries()].filter(([k]) => keys.has(k));
  if (!picked.length) { menuMsg = "Check the groceries you want, then press Save."; render(); return; }
  await sendPicked(picked);
};
window.removeMenu = async () => {
  const node = curNode(), m = menuNode(node);
  if (!m || !confirm("Remove the Grocery Menu from this folder? Your Grocery List stays.")) return;
  node.children = node.children.filter(c => c !== m);
  menuOpen = false; render(); await save();
};

/* ---------- Edit / Lock ---------- */
window.toggleEdit = () => { commitPending(); editMode = !editMode; sel = new Set(); editRef = null; if (editMode) { menuEdit = false; menuTools = false; menuAddMode = false; menuAdd = null; glEdit = false; glSelId = null; plusOpen = false; plusKind = null; } render(); };
/* the arrows: move the checked folders one step up or down */
window.fMove = async dir => {
  const c = curNode().children, S = selFolderIds();
  if (!S.size) return;
  const swap = (i, j) => { const t = c[i]; c[i] = c[j]; c[j] = t; };
  if (dir < 0) { for (let i = 1; i < c.length; i++) if (S.has(c[i].id) && !S.has(c[i - 1].id)) swap(i, i - 1); }
  else { for (let i = c.length - 2; i >= 0; i--) if (S.has(c[i].id) && !S.has(c[i + 1].id)) swap(i, i + 1); }
  render(); await save();
};
window.toggleLock = () => { commitPending(); locked = !locked; if (locked) { editMode = false; menuEdit = false; menuTools = false; menuAddMode = false; menuAdd = null; glEdit = false; glSelId = null; plusOpen = false; plusKind = null; } editRef = null; render(); };

/* first tap on an underlined word only shows the box (no keyboard); tapping the box brings up the keyboard */
function apply(inp) {
  const kind = inp.dataset.kind, id = Number(inp.dataset.id), field = inp.dataset.field, val = inp.value.trim();
  const node = curNode();
  if (kind === "title") { if (val) node.name = val; }
  else if (kind === "list") { const k = node.children.find(x => x.id === id); if (k && val) { k.name = val; if (!k.kind && val.trim().toLowerCase() === "grocery list") k.kind = "folder"; } }
  else { const it = allItems(node).find(x => x.id === id); if (it) { if (field === "name") { if (val) it.name = val; } else it[field] = field === "price" ? fmtPrice(val) : val; } }
}
function commitPending() {
  const inp = document.querySelector(".edit-in");
  if (!inp || !editRef) return;
  apply(inp); editRef = null; save();
}
document.addEventListener("click", e => {
  const t = e.target.closest(".edit-tap");
  if (!t) return;
  commitPending();
  editRef = { kind: t.dataset.kind, id: Number(t.dataset.id), field: t.dataset.field };
  render();
});
document.addEventListener("focusout", e => {
  if (e.target.classList && e.target.classList.contains("edit-in") && editRef) { apply(e.target); editRef = null; save(); render(); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.classList && e.target.classList.contains("edit-in")) e.target.blur();
});

/* keep the box being typed in above the on-screen keyboard */
function keepInView() {
  const el = document.activeElement;
  if (el && el.matches && el.matches("input, textarea")) el.scrollIntoView({ block: "center", behavior: "smooth" });
}
document.addEventListener("focusin", () => { setTimeout(keepInView, 350); });
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { setTimeout(keepInView, 100); });

/* the three folders every shopping list starts with; folders made under the old design move into Items */
function ensureBase() {
  let changed = false;
  const kids = root.children;
  let menu = kids.find(c => c.kind === "menu"), gl = kids.find(isGL), it = kids.find(isItems);
  if (!menu) { menu = newNode("Grocery Menu"); menu.kind = "menu"; changed = true; }
  if (!gl) { gl = newNode("Grocery List"); gl.kind = "glist"; changed = true; }
  if (!it) { it = newNode("Items"); it.kind = "ilist"; changed = true; }
  const base = [menu, gl, it];
  const rest = kids.filter(c => !base.includes(c));
  if (!root.v2) {
    rest.forEach(c => {
      if (c.kind === "menu") return;                                   // one Grocery Menu is enough
      if (isGL(c)) { gl.items = gl.items.concat(c.items); return; }    // other Grocery Lists merge into the main one
      if (isItems(c)) { it.children = it.children.concat(c.children); it.items = it.items.concat(c.items); return; }
      const g2 = glNode(c);                                           // a store folder: its Grocery List joins the main one, its menu goes away
      if (g2) gl.items = gl.items.concat(g2.items);
      c.children = c.children.filter(x => x.kind !== "menu" && !isGL(x));
      it.children.push(c);
    });
    root.children = base;
    root.v2 = true; changed = true;
  } else if (kids.slice(0, 3).some((c, i) => c !== base[i])) {
    root.children = base.concat(rest); changed = true;
  }
  return changed;
}

/* ---------- start ---------- */
render();
(async () => {
  try {
    root = await loadRoot();
    if (root && ensureBase()) await save();
    readPending();
    if (root && pendingAdd) applyPending(glNode(root));
    if (!root) loadMsg = "Please sign in to use your Shopping List.";
    try {
      const user = await waitForUser();
      if (user) { const snap = await getDoc(doc(db, "users", user.uid, "groceryMenu", "main")); if (snap.exists()) { menuInfo = snap.data().info || {}; menuCustom = snap.data().custom || {}; menuRenames = snap.data().renames || {}; menuHidden = snap.data().hidden || []; menuFolderNames = snap.data().folders || {}; setCustomMenu(menuCustom, menuHidden); MENU = buildMenu(); } }
    } catch (e) { console.error(e); }
  } catch (e) { console.error(e); loadMsg = "Could not reach your Shopping List. Try again."; }
  render();
})();
