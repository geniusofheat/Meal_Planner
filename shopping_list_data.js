/* ============================================================
   SHOPPING LIST — lists inside lists, any depth.
   A list holds either lists or items. Data: shopping_data.js
   ============================================================ */
import { auth } from './firebase_config.js';
import { loadRoot, saveRoot, newNode, newId, priceNumber, money, fmtPrice, ROOT_NAME } from './shopping_data.js';
import { CATEGORY_ORDER } from './grocery_menu_items.js';

let root = null;          // the whole tree
let path = [];            // ids of the lists opened, from the main list down
let locked = false;
let editMode = false;
let editRef = null;       // the one thing being changed: { kind: "title"|"list"|"item", id, field }
let plusOpen = false;     // the + panel is showing
let plusKind = null;      // null (choosing), "list" or "item"
let loadMsg = "Loading your lists...";
let sel = new Set();      // checked in Edit mode, ready to move: "f12" (folder) / "i34" (item)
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

async function save() { try { await saveRoot(root); } catch (e) { console.error(e); } }

/* ---------- rendering ---------- */
function rowCount(k) {
  const l = k.children.length, n = k.items.length;
  const f = l + (l === 1 ? " folder" : " folders"), i = n + (n === 1 ? " item" : " items");
  return l && n ? f + " · " + i : l ? f : i;
}

function editBtn(kind, id, field, value, label, cls, shownText) {
  if (editRef && editRef.kind === kind && editRef.id === id && editRef.field === field) {
    return `<input class="text-input edit-in ${cls === "title" ? "title-edit" : ""}" data-kind="${kind}" data-id="${id}" data-field="${field}" placeholder="${label}" aria-label="${label}" value="${esc(field === "price" && !value ? "$" : value)}">`;
  }
  const shown = value ? esc(shownText || value) : `<em>Add ${label.toLowerCase()}</em>`;
  return `<button class="edit-tap ${cls || ""}" data-kind="${kind}" data-id="${id}" data-field="${field}">${shown}</button>`;
}

function itemRow(item) {
  const info = [item.serving, item.price].filter(Boolean).map(esc).join(" · ");
  return `
    <div class="row ${item.checked ? "done" : ""}">
      ${editMode && !locked
        ? `<button class="check-btn sel-btn ${sel.has("i" + item.id) ? "sel-on" : ""}" onclick="toggleSel('i${item.id}')" aria-pressed="${sel.has("i" + item.id)}" aria-label="Select ${esc(item.name)} to move"><span class="box">${CHECK_SVG}</span></button>`
        : `<button class="check-btn" onclick="toggleCheck(${item.id})" aria-pressed="${!!item.checked}" aria-label="${item.checked ? "Uncheck " : "Check "}${esc(item.name)}"><span class="box">${CHECK_SVG}</span></button>`}
      <div class="row-text">
        ${editMode && !locked ? editBtn("item", item.id, "name", item.name, "Item name", "row-name") : `<span class="row-name">${esc(item.name)}</span>`}
        ${!locked
          ? `<div class="edit-fields">${editBtn("item", item.id, "serving", item.serving || "", "Serving size", "edit-chip")}${editBtn("item", item.id, "price", item.price || "", "Price", "edit-chip", item.price)}</div>`
          : (info ? `<span class="row-info">${info}</span>` : "")}
      </div>
      ${editMode && !locked ? `<button class="remove-btn" onclick="removeItem(${item.id})" aria-label="Remove ${esc(item.name)}">${X_SVG}</button>` : ""}
    </div>`;
}

function itemsHtml(node) {
  const groups = new Map();
  node.items.forEach(i => { const c = i.category || ""; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(i); });
  const order = [""].concat(CATEGORY_ORDER.filter(c => groups.has(c)), [...groups.keys()].filter(c => c && !CATEGORY_ORDER.includes(c)));
  return order.filter(c => groups.has(c)).map(c => {
    let list = groups.get(c);
    if (c) list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    list = [...list.filter(i => !i.checked), ...list.filter(i => i.checked)];
    return `<section class="node">${c ? `<h2 class="group-title cat-title">${esc(c)}</h2>` : ""}<div class="rows">${list.map(itemRow).join("")}</div></section>`;
  }).join("");
}

function listsHtml(node) {
  if (!node.children.length) return "";
  const editing = editMode && !locked;
  return `<section class="node"><div class="rows">${node.children.map(k => `
    <div class="row sub-row">
      ${editing
        ? `<button class="check-btn sel-btn ${sel.has("f" + k.id) ? "sel-on" : ""}" onclick="toggleSel('f${k.id}')" aria-pressed="${sel.has("f" + k.id)}" aria-label="Select ${esc(k.name)} to move"><span class="box">${CHECK_SVG}</span></button>
           <div class="sub-name">${editBtn("list", k.id, "name", k.name, "Folder title", "")}</div><span class="sub-count">${rowCount(k)}</span>
           <button class="remove-btn" onclick="removeList(${k.id})" aria-label="Remove ${esc(k.name)}">${X_SVG}</button>`
        : `<button class="sub-open" onclick="openList(${k.id})"><span class="row-name">${esc(k.name)}</span><span class="row-info">${rowCount(k)}</span><span class="chev" aria-hidden="true">›</span></button>`}
    </div>`).join("")}</div></section>`;
}

/* the Setup instructions container: one question, the box and Save */
function setupHtml(node, isRoot) {
  const word = plusKind === "item" ? "item" : "folder";
  const nameWord = plusKind === "item" ? "a name" : "a name";
  const auto = isRoot && !node.children.length && !node.items.length;   // first folder: nothing to cancel
  return `<h2 class="setup-title">Setup instructions:</h2><div class="card setup-card">
    <p class="step-t">Please give the new ${word} ${nameWord}.</p>
    <div class="step-input"><input id="plusName" class="text-input" placeholder="Title of the new ${word}" aria-label="Title of the new ${word}">
      <button class="btn-dark" onclick="plusConfirm()">Save</button>${auto ? "" : `<button class="remove-btn" onclick="plusCancel()" aria-label="Cancel">${X_SVG}</button>`}</div>
    ${plusKind === "item" ? `<div class="step-input"><input id="plusServing" class="text-input small-in" placeholder="Serving size" aria-label="Serving size"><input id="plusPrice" class="text-input small-in" placeholder="Price" aria-label="Price" inputmode="decimal" value="$"></div>` : ""}</div>`;
}

/* the title row inside each section's container: the title with its count on the left, the buttons on the right */
function sectionHead(label, count, kind, withMain, node) {
  let btns = "";
  if (!locked) btns += `<button class="pill-sm" onclick="plusFor('${kind}')" aria-label="Add to ${label}">Add +</button>`;
  if (withMain) {
    if (!locked) {
      btns += `<button class="pill-sm ${editMode ? "on" : ""}" id="editBtn" onclick="toggleEdit()">${editMode ? "Done" : "Edit"}</button>`;
      if (editMode) btns += `<button class="pill-sm" id="moveBtn" onclick="openMove()">Move${sel.size ? " (" + sel.size + ")" : ""}</button>`;
    }
    if (node.items.length) btns += `<button class="pill-sm ${locked ? "on" : ""}" id="lockBtn" onclick="toggleLock()" aria-pressed="${locked}">${locked ? "Unlock" : "Lock"}</button>`;
  }
  return `<div class="sec-head"><h2 class="group-title">${label} - ${count}</h2><div class="row-btns">${btns}</div></div>`;
}

/* every folder (not the main page) has a Folders section and an Items section */
function sectionsHtml(node, isRoot) {
  const empty = !node.items.length && !node.children.length;
  let html = "";
  if (isRoot && empty && !plusOpen) { plusOpen = true; plusKind = "list"; }   // first folder: ask right away
  const setup = plusOpen && plusKind && !locked ? `<div class="setup-in">${setupHtml(node, isRoot)}</div>` : "";
  const forItems = plusKind === "item" && !isRoot;
  html += `<div class="sec-box">${sectionHead("Folders", node.children.length, "list", true, node)}${forItems ? "" : setup}${listsHtml(node)}</div>`;
  if (!isRoot) html += `<div class="sec-box">${sectionHead("Items", node.items.length, "item", false, node)}${forItems ? setup : ""}${itemsHtml(node)}</div>`;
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

  $("titleSlot").innerHTML = `<h1 id="pageTitle">${editing && !isRoot ? editBtn("title", node.id, "name", node.name, "Folder title", "title") : esc(node.name)}</h1>`;
  /* the total belongs only to a folder that holds items, and adds only its own items */
  const hasCost = node.items.length > 0;
  $("totalCost").textContent = "Total Cost " + money(node.items.reduce((t, i) => t + priceNumber(i.price), 0));
  $("totalCost").classList.toggle("hidden", !hasCost);
  document.querySelector(".lists-row").classList.toggle("hidden", !hasCost);
  $("helpBtn").classList.toggle("hidden", !isRoot);
  $("startHelp").classList.toggle("hidden", !isRoot);
  const done = node.items.filter(i => i.checked).length;
  $("progressFill").style.width = (node.items.length ? Math.round(done / node.items.length * 100) : 0) + "%";

  $("bottomRow").classList.toggle("hidden", !node.items.length);

  const empty = !node.items.length && !node.children.length;
  $("grocery-list").innerHTML = sectionsHtml(node, isRoot);

  renderCrumbs();
  const inp = plusOpen && plusKind ? $("plusName") : null;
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
function go(newPath) { commitPending(); sel = new Set(); path = newPath; plusOpen = false; plusKind = null; editRef = null; render(); window.scrollTo(0, 0); }
window.openList = id => go(path.concat([id]));
window.openPath = k => go(path.slice(0, k));

window.handleBack = function () {
  if (path.length) { go(path.slice(0, -1)); return; }
  let account = "";
  try { account = localStorage.getItem("mealplanner_account") || ""; } catch (e) {}
  const user = auth.currentUser;
  window.location.href = (account === "full" || (user && user.isFullVersion)) ? "meal_planner_full.html" : "meal_planner_free.html";
};

/* ---------- the + button ---------- */
window.plusTap = function () { plusOpen = true; plusKind = null; render(); };
window.plusFor = k => { plusOpen = true; plusKind = k; render(); window.scrollTo(0, 0); };
window.plusPick = k => { plusOpen = true; plusKind = k; render(); };
window.plusCancel = () => { plusOpen = false; plusKind = null; render(); };
window.plusConfirm = async function () {
  const name = ($("plusName") || {}).value ? $("plusName").value.trim() : "";
  if (!name) return;
  const node = curNode();
  if (plusKind === "list") node.children.unshift(newNode(name));
  else node.items.unshift({ id: newId(), name, category: "", checked: false, serving: ($("plusServing").value || "").trim(), price: fmtPrice($("plusPrice").value) });
  plusOpen = false; plusKind = null;
  render();
  await save();
};
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.closest && e.target.closest(".setup-card") && e.target.tagName === "INPUT") { e.preventDefault(); window.plusConfirm(); }
});

/* ---------- items ---------- */
window.toggleCheck = async id => {
  const it = curNode().items.find(i => i.id === id);
  if (it) { it.checked = !it.checked; render(); await save(); }
};
window.removeItem = async id => { const n = curNode(); n.items = n.items.filter(i => i.id !== id); render(); await save(); };
window.clearChecked = async () => { const n = curNode(); n.items = n.items.filter(i => !i.checked); render(); await save(); };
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
  $("moveOverlay").style.display = "flex";
};
function paintMove() {
  const here = nodeByPath(mv.path);
  const skip = selFolderIds();
  const names = [root].concat(mv.path.map((id, i) => nodeByPath(mv.path.slice(0, i + 1))));
  $("moveCrumbs").innerHTML = names.map(n => esc(n.name)).join(" › ");
  const kids = here.children.filter(c => !skip.has(c.id));
  $("moveList").innerHTML = kids.length
    ? kids.map(c => `<button class="move-row" onclick="mvOpen(${c.id})"><span>${esc(c.name)}</span><span class="chev" aria-hidden="true">›</span></button>`).join("")
    : `<p class="move-none">No folders inside ${esc(here.name)}.</p>`;
  $("moveUp").classList.toggle("hidden", !mv.path.length);
  $("moveMsg").textContent = mv.msg || "";
  $("moveSave").textContent = "Save here: " + here.name;
}
window.mvOpen = id => { mv.path.push(id); mv.msg = ""; paintMove(); };
window.mvUp = () => { mv.path.pop(); mv.msg = ""; paintMove(); };
window.mvCancel = () => { mv = null; $("moveOverlay").style.display = "none"; };
window.mvSave = async function () {
  const dest = nodeByPath(mv.path), src = curNode();
  const items = src.items.filter(i => sel.has("i" + i.id));
  const folders = src.children.filter(c => sel.has("f" + c.id));
  if (dest === src) { mv.msg = "Pick a different folder."; paintMove(); return; }
  if (items.length && dest === root) { mv.msg = "Items go inside a folder. Open a folder first."; paintMove(); return; }
  src.items = src.items.filter(i => !items.includes(i));
  src.children = src.children.filter(c => !folders.includes(c));
  dest.items.unshift(...items);
  dest.children.unshift(...folders);
  sel = new Set();
  mvCancel();
  render();
  await save();
};

/* ---------- Edit / Lock ---------- */
window.toggleEdit = () => { commitPending(); editMode = !editMode; sel = new Set(); editRef = null; render(); };
window.toggleLock = () => { commitPending(); locked = !locked; if (locked) { editMode = false; plusOpen = false; plusKind = null; } editRef = null; render(); };

/* first tap on an underlined word only shows the box (no keyboard); tapping the box brings up the keyboard */
function apply(inp) {
  const kind = inp.dataset.kind, id = Number(inp.dataset.id), field = inp.dataset.field, val = inp.value.trim();
  const node = curNode();
  if (kind === "title") { if (val) node.name = val; }
  else if (kind === "list") { const k = node.children.find(x => x.id === id); if (k && val) k.name = val; }
  else { const it = node.items.find(x => x.id === id); if (it) { if (field === "name") { if (val) it.name = val; } else it[field] = field === "price" ? fmtPrice(val) : val; } }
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

/* ---------- start ---------- */
render();
(async () => {
  try {
    root = await loadRoot();
    if (!root) loadMsg = "Please sign in to use your Shopping List.";
  } catch (e) { console.error(e); loadMsg = "Could not reach your Shopping List. Try again."; }
  render();
})();
