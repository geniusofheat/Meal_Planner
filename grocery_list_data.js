/* ============================================================
   GROCERY LIST DATA — FIRESTORE VERSION
   ============================================================ */

import { auth, db } from './firebase_config.js';
import {
  doc, getDoc, setDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

/* =========================
   STATE
   ========================= */
let groceryLists = {};
let tree = {};            // lists inside lists: { listName: { children: [ {id,name,items:[],children:[]} ] } }
let viewPath = [];        // ids of the lists opened, from the main list down
let addingSub = false;    // the "new list" box is showing
let activeListName = "Default";

let locked = false;
let itemCounter = 0;
let showingSavedLists = false;
let menuOpen = false;
let editMode = false;
let editField = null;     // the one thing being changed: { id, field } with field name | serving | price
let menuInfo = {};        // saved serving size and price per menu item: { Eggs: { serving, price } }
let openCats = new Set(); // menu categories that are expanded
let openItem = null;
const menuChecked = new Set();      // menu item whose serving size / price fields are showing

/* =========================
   FIRESTORE PATH
   users/{uid}/groceryData/main   (Grocery List)
   users/{uid}/shoppingData/main  (Shopping List)
   ========================= */
/* Two lists share this page: the Grocery List and the Shopping List.
   Each keeps its own data: users/{uid}/groceryData/main and users/{uid}/shoppingData/main */
let mode = "grocery";
try { if (localStorage.getItem("mealplanner_list_mode") === "shopping") mode = "shopping"; } catch (e) {}
const LABELS = {
  grocery:  { page: "Groceries", list: "Grocery List", menu: "Grocery Menu", dataDoc: "groceryData" },
  shopping: { page: "Shopping",  list: "Shopping List", menu: "Shopping Menu", dataDoc: "shoppingData" }
};
function getRef(uid) {
  return doc(db, "users", uid, LABELS[mode].dataDoc, "main");
}

/* =========================
   LOAD FROM FIRESTORE
   ========================= */
async function loadLists() {
  const user = auth.currentUser;
if (!user) return;

  const loadingMode = mode;
  const snap = await getDoc(getRef(user.uid));
  if (loadingMode !== mode) return;   // the other list was opened while this one was loading

  if (snap.exists()) {
    const data = snap.data();
    groceryLists = data.lists || {};
    activeListName = data.activeListName || "Default";
    menuInfo = data.menuInfo || {};
    tree = data.tree || {};
    viewPath = [];
  } else {
    groceryLists = { Default: [] };
    tree = {};
    activeListName = "Default";
    await saveLists();
  }

  renderList();
}

/* =========================
   SAVE TO FIRESTORE
   ========================= */
async function saveLists() {
  const user = auth.currentUser;
  if (!user) return;

  await setDoc(getRef(user.uid), {
    lists: groceryLists,
    activeListName,
    menuInfo,
    tree
  });
}

/* =========================
   CATEGORIES
   ========================= */
const MENU = {
  'Produce': [
    'Apples','Apricots','Artichokes','Arugula','Asparagus','Avocados','Bananas','Basil','Beets','Bell peppers',
    'Blackberries','Blueberries','Bok choy','Broccoli','Brussels sprouts','Butternut squash','Cabbage','Cantaloupe',
    'Carrots','Cauliflower','Celery','Cherries','Cilantro','Clementines','Collard greens','Corn on the cob',
    'Cranberries','Cucumbers','Dill','Eggplant','Fennel','Garlic','Ginger','Grapefruit','Grapes','Green beans',
    'Green onions','Honeydew','Jalapenos','Kale','Kiwi','Leeks','Lemons','Lettuce','Limes','Mangoes','Mint',
    'Mushrooms','Nectarines','Okra','Onions','Oranges','Oregano','Papayas','Parsley','Parsnips','Peaches','Pears',
    'Peas','Pineapple','Plums','Pomegranates','Potatoes','Pumpkin','Radishes','Raspberries','Red onions','Rosemary',
    'Rutabaga','Sage','Shallots','Spaghetti squash','Spinach','Strawberries','Sweet potatoes','Tangerines','Thyme',
    'Tomatoes','Turnips','Watermelon','Yams','Yellow squash','Zucchini'
  ],
  'Dairy and eggs': [
    'Almond milk','Buttermilk','Butter','Cheddar cheese','Cottage cheese','Cream cheese','Eggs','Egg whites',
    'Feta cheese','Greek yogurt','Half and half','Heavy cream','Margarine','Mozzarella cheese','Oat milk',
    'Parmesan cheese','Provolone cheese','Ricotta cheese','Shredded cheese','Sour cream','Soy milk','String cheese',
    'Swiss cheese','Whipped cream','Whole milk','2% milk','Skim milk','Yogurt'
  ],
  'Meat and fish': [
    'Bacon','Beef roast','Brisket','Chicken breasts','Chicken drumsticks','Chicken thighs','Chicken wings','Clams',
    'Cod','Crab','Duck','Flank steak','Ground beef','Ground chicken','Ground pork','Ground turkey','Ham','Lamb chops',
    'Lobster','Mussels','Oysters','Pork chops','Pork loin','Pork ribs','Pork shoulder','Ribeye steak','Salmon',
    'Scallops','Shrimp','Sirloin steak','Smoked sausage','Sausage','Tilapia','Tuna steaks','Turkey breast','Whole chicken'
  ],
  'Deli': [
    'Bologna','Deli chicken','Deli ham','Deli turkey','Hummus','Olives','Pastrami','Potato salad','Prepared salads',
    'Rotisserie chicken','Roast beef','Salami','Sliced cheese','Coleslaw','Pickles'
  ],
  'Bakery': [
    'Bagels','Baguette','Birthday cake','Bread','Brioche buns','Cake','Ciabatta','Cookies','Cupcakes','Croissants',
    'Donuts','English muffins','Hamburger buns','Hot dog buns','Muffins','Pie','Pita bread','Rolls','Sourdough bread',
    'Tortillas','Wheat bread'
  ],
  'Frozen': [
    'Frozen berries','Frozen broccoli','Frozen corn','Frozen dinners','Frozen fish sticks','Frozen fruit','Frozen peas',
    'Frozen pizza','Frozen shrimp','Frozen vegetables','Frozen waffles','French fries','Ice cream','Ice cubes',
    'Popsicles','Tater tots'
  ],
  'Canned and jarred': [
    'Applesauce','Baked beans','Black beans','Canned corn','Canned fruit','Canned peaches','Canned tomatoes',
    'Canned tuna','Chicken broth','Beef broth','Chickpeas','Coconut milk','Diced tomatoes','Green beans (canned)',
    'Kidney beans','Pasta sauce','Pinto beans','Refried beans','Soup','Tomato paste','Tomato sauce','Vegetable broth'
  ],
  'Pantry': [
    'Breadcrumbs','Brown rice','Cereal','Cornmeal','Couscous','Grits','Lentils','Macaroni','Noodles','Oatmeal','Oats',
    'Olive oil','Pancake mix','Pasta','Peanut butter','Quinoa','Ramen','Rice','Spaghetti','Vegetable oil','Vegetable shortening'
  ],
  'Spices and baking': [
    'Baking powder','Baking soda','Black pepper','Brown sugar','Cinnamon','Chili powder','Chocolate chips','Cocoa powder',
    'Confectioners sugar','Cornstarch','Cumin','Flour','Garlic powder','Honey','Italian seasoning','Maple syrup',
    'Molasses','Nutmeg','Onion powder','Paprika','Red pepper flakes','Salt','Sugar','Vanilla extract','Yeast'
  ],
  'Condiments and sauces': [
    'Barbecue sauce','Hot sauce','Jam','Jelly','Ketchup','Mayonnaise','Mustard','Pickle relish','Ranch dressing',
    'Salad dressing','Salsa','Soy sauce','Steak sauce','Syrup','Vinegar','Worcestershire sauce'
  ],
  'Snacks': [
    'Candy','Cheese crackers','Chips','Chocolate','Cookies (packaged)','Crackers','Granola bars','Nuts','Peanuts','Popcorn',
    'Pretzels','Raisins','Tortilla chips','Trail mix'
  ],
  'Beverages': [
    'Apple juice','Bottled water','Coffee (ground)','Energy drinks','Ginger ale','Iced tea','Juice','Lemonade','Orange juice',
    'Soda','Sparkling water','Sports drinks','Tea bags'
  ]
};

const CATEGORIES = Object.keys(MENU).concat(['Other']);

const KEYWORDS = [
  ['Produce', ['apple','banana','lemon','lime','onion','garlic','potato','tomato','lettuce','spinach','pepper','carrot','celery','berry','fruit','herb','squash','melon','bean sprout']],
  ['Dairy and eggs', ['milk','egg','cheese','butter','yogurt','cream']],
  ['Meat and fish', ['chicken','beef','pork','sausage','bacon','shrimp','fish','salmon','steak','turkey','ham','lamb']],
  ['Bakery', ['bread','bun','roll','bagel','tortilla','cake','muffin']],
  ['Frozen', ['frozen','ice cream']],
  ['Pantry', ['rice','pasta','cereal','oat','noodle','flour','oil']],
  ['Spices and baking', ['sugar','salt','spice','vanilla']],
  ['Condiments and sauces', ['sauce','dressing','ketchup','mustard','mayo']],
  ['Snacks', ['chip','cracker','cookie','candy','nut','popcorn']],
  ['Beverages', ['juice','soda','water','coffee','tea','drink']]
];

function guessCategory(name) {
  const n = name.trim().toLowerCase();
  const stem = w => w.replace(/(es|s)$/, "");

  // 1. exact match against the menu lists (ignoring plural endings)
  for (const cat of Object.keys(MENU)) {
    if (MENU[cat].some(i => stem(i.toLowerCase()) === stem(n))) return cat;
  }
  // 2. the typed name contains a menu item (longest item wins)
  let best = null, bestLen = 0;
  for (const cat of Object.keys(MENU)) {
    for (const i of MENU[cat]) {
      const key = stem(i.toLowerCase());
      if (key.length > 3 && n.indexOf(key) !== -1 && key.length > bestLen) { best = cat; bestLen = key.length; }
    }
  }
  if (best) return best;
  // 3. keywords
  for (const [cat, words] of KEYWORDS) {
    if (words.some(w => n.includes(w))) return cat;
  }
  return 'Other';
}

function esc(t) {
  return String(t).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* =========================
   GET ACTIVE ITEMS
   ========================= */
function rootNode() {
  if (!tree[activeListName]) tree[activeListName] = { children: [] };
  if (!tree[activeListName].children) tree[activeListName].children = [];
  return tree[activeListName];
}
function curNode() {
  let n = rootNode();
  for (const id of viewPath) {
    const c = (n.children || []).find(x => x.id === id);
    if (!c) { viewPath = []; return rootNode(); }
    n = c;
  }
  if (!n.children) n.children = [];
  if (!n.items) n.items = [];
  return n;
}
function countAll(n) {
  return (n.items || []).length + (n.children || []).reduce((t, c) => t + countAll(c), 0);
}
function setItems(arr) {
  if (viewPath.length) curNode().items = arr; else groceryLists[activeListName] = arr;
}
function getItems() {
  if (!groceryLists[activeListName]) {
    groceryLists[activeListName] = [];
  }
  const items = viewPath.length ? curNode().items : groceryLists[activeListName];
  items.forEach(i => { if (mode === 'shopping') i.category = ''; else if (!i.category || !CATEGORIES.includes(i.category)) i.category = guessCategory(i.name); });
  return items;
}

/* =========================
   INIT AFTER LOGIN
   ========================= */
auth.onAuthStateChanged(user => {
  if (user) loadLists();
});

const CHECK_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const X_SVG = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';

/* =========================
   RENDER
   ========================= */
function show(id, on) {
  document.getElementById(id).classList.toggle("hidden", !on);
}

function infoFor(item) {
  if (item.serving || item.price) return { serving: item.serving || "", price: item.price || "" };
  return menuInfo[item.name] || { serving: "", price: "" };
}

/* in Edit mode each piece of text is tappable; only the tapped one turns into a box */
function editPart(item, field, value, label) {
  if (editField && editField.id === item.id && editField.field === field) {
    return `<input class="text-input edit-in" data-id="${item.id}" data-field="${field}" placeholder="${label || "Item name"}" aria-label="${label || "Item name"}" value="${esc(value)}">`;
  }
  const shown = value ? esc(value) : `<em>${label}</em>`;
  return `<button class="edit-tap ${field === "name" ? "row-name" : "edit-chip"}" data-id="${item.id}" data-field="${field}">${shown}</button>`;
}

function rowHtml(item) {
  return `
            <div class="row ${item.checked ? "done" : ""}">
              <button class="check-btn" onclick="toggleCheck(${item.id})"
                      aria-pressed="${!!item.checked}"
                      aria-label="${item.checked ? "Uncheck " : "Check "}${esc(item.name)}">
                <span class="box">${CHECK_SVG}</span>
              </button>
              <div class="row-text">
                ${editMode ? editPart(item, "name", item.name, "") : `<span class="row-name">${esc(item.name)}</span>`}
                ${editMode ? `<div class="edit-fields">${editPart(item, "serving", infoFor(item).serving, "Serving size")}${editPart(item, "price", infoFor(item).price, "Price")}</div>`
                  : (infoFor(item).serving || infoFor(item).price ? `<span class="row-info">${[infoFor(item).serving, infoFor(item).price].filter(Boolean).map(esc).join(" · ")}</span>` : "")}
              </div>
              ${editMode && !locked ? `<button class="remove-btn" onclick="removeItem(${item.id})" aria-label="Remove ${esc(item.name)}">${X_SVG}</button>` : ""}
            </div>`;
}

function renderList() {
  const el = document.getElementById("grocery-list");
  const items = mode === "shopping" ? allItems() : getItems();
  const doneCount = items.filter(i => i.checked).length;
  const node = curNode();
  const kids = node.children;

  /* header */
  document.querySelector(".list-title").textContent = viewPath.length ? node.name : LABELS[mode].list;
  document.getElementById("summary").textContent =
    viewPath.length ? items.length + " items" :
    activeListName !== "Default" ? activeListName + " - " + items.length + " items" :
    items.length === 0 ? (kids.length ? kids.length + (kids.length === 1 ? " list" : " lists") + ", no items yet" : "Your list is empty") :
    doneCount + " of " + items.length + " in the cart";
  let total = 0, priced = 0;
  items.forEach(i => {
    const m = String(infoFor(i).price || "").replace(/,/g, "").match(/\d+(\.\d+)?/);
    if (m) { total += parseFloat(m[0]); priced++; }
  });
  document.getElementById("totalCost").textContent =
    priced ? "Total: $" + total.toFixed(2) + " (" + priced + " priced)" : "";
  document.getElementById("progressFill").style.width =
    items.length ? Math.round(doneCount / items.length * 100) + "%" : "0%";

  const lockBtn = document.getElementById("lockBtn");
  lockBtn.textContent = locked ? "Unlock" : "Lock";
  lockBtn.classList.toggle("on", locked);
  lockBtn.setAttribute("aria-pressed", locked);
  document.getElementById("menuBtn").disabled = locked;
  show("menuBtn", mode !== "shopping");
  if (mode === "shopping") menuOpen = false;

  /* panels */
  document.body.classList.toggle("menu-view", menuOpen && !locked);
  if (locked) editMode = false;
  show("addPanel", !locked && mode !== "shopping");
  show("entryFields", !locked && mode !== "shopping" && document.getElementById("textInput").value.trim() !== "");
  show("listHead", !locked && !showingSavedLists);
  show("editBtn", items.length > 0 || kids.length > 0);
  show("plusBtn", !locked);
  renderCrumbs();
  show("editNote", editMode && (items.length > 0 || kids.length > 0) && !locked && !showingSavedLists);
  document.getElementById("editBtn").textContent = editMode ? "Done" : "Edit";
  show("menuHead", menuOpen && !locked);
  show("menuPanel", menuOpen && !locked);
  show("emptyState", items.length === 0 && kids.length === 0 && !viewPath.length && !showingSavedLists);
  show("clearBtn", doneCount > 0 && !locked && !showingSavedLists);
  if (menuOpen && !locked) renderMenu(items);

  /* saved lists view */
  if (showingSavedLists) {
    el.innerHTML = renderSavedListsPanel();
    return;
  }

  /* list grouped by category */
  if (mode === "shopping") { el.innerHTML = renderShopTree(); return; }

  const subBox = (kids.length || addingSub) ? `
      <section>
        <div class="section-head">
          <h2 class="group-title">Lists</h2>
          <span class="section-count">${kids.length}</span>
        </div>
        <div class="rows">
          ${addingSub ? `<div class="row sub-add">
            <input id="subInput" class="text-input" placeholder="Name of the new list" aria-label="Name of the new list" onkeydown="if(event.key==='Enter'){event.stopPropagation();confirmSub();}">
            <button class="btn-dark" onclick="confirmSub()">Add</button>
            <button class="remove-btn" onclick="cancelSub()" aria-label="Cancel">${X_SVG}</button>
          </div>` : ""}
          ${kids.map(k => `
            <div class="row sub-row">
              <button class="sub-open" onclick="openSub(${k.id})">
                <span class="row-name">${esc(k.name)}</span>
                <span class="row-info">${countAll(k)} items${(k.children || []).length ? " · " + k.children.length + " lists" : ""}</span>
                <span class="chev" aria-hidden="true">›</span>
              </button>
              ${editMode && !locked ? `<button class="remove-btn" onclick="removeSub(${k.id})" aria-label="Remove ${esc(k.name)}">${X_SVG}</button>` : ""}
            </div>`).join("")}
        </div>
      </section>` : "";

  el.innerHTML = subBox + (mode === 'shopping' ? [''] : CATEGORIES).map(cat => {
    const list = items.filter(i => i.category === cat);
    if (!list.length) return "";
    const sorted = [...list.filter(i => !i.checked), ...list.filter(i => i.checked)];
    const done = list.filter(i => i.checked).length;
    return `
      <section>
        <div class="section-head">
          <h2 class="group-title">${cat || "Items"}</h2>
          <span class="section-count">${done} of ${list.length}</span>
        </div>
        <div class="rows">
          ${sorted.map(rowHtml).join("")}
        </div>
      </section>`;
  }).join("");
}

function renderMenu(items) {
  const has = n => items.some(i => i.name.toLowerCase() === n.toLowerCase());
  document.getElementById("menuPanel").innerHTML = Object.keys(MENU).map((cat, ci) => {
    const open = openCats.has(cat);
    return `
    <div class="menu-cat">
      <div class="cat-head">
        <button class="cat-row" onclick="toggleCat(${ci})" aria-expanded="${open}">
          <span>${cat}</span><span class="cat-mark">${open ? "[–]" : "[+]"}</span>
        </button>
        <button class="btn-dark cat-save" onclick="saveChecked(${ci})">Save</button>
      </div>
      ${open ? MENU[cat].map((n, ni) => {
        const info = menuInfo[n];
        const bits = info ? [info.serving, info.price].filter(Boolean).map(esc).join(" · ") : "";
        const editing = openItem === n;
        const onList = has(n);
        return `
        <div class="opt-row">
          <input type="checkbox" class="opt-check" aria-label="Select ${n}" ${menuChecked.has(n) || onList ? "checked" : ""} ${onList ? "disabled" : ""} onchange="toggleMenuCheck(${ci},${ni})">
          <button class="opt-name" onclick="pickMenu(${ci},${ni})">${n}</button>
          ${bits && !editing ? `<span class="opt-info">${bits}</span>` : ""}
        </div>
        ${editing ? `
        <div class="opt-form">
          <div class="form-line">
            <input id="mi_serving" class="text-input" placeholder="Serving size" aria-label="Serving size for ${n}" value="${info ? esc(info.serving || "") : ""}">
            <button class="btn-dark" onclick="saveMenuInfo()">Save</button>
          </div>
          <div class="form-line">
            <input id="mi_price" class="text-input" placeholder="Price" aria-label="Price for ${n}" value="${info ? esc(info.price || "") : ""}">
            <button class="btn-dark" onclick="saveMenuInfo()">Save</button>
          </div>
        </div>` : ""}`;
      }).join("") : ""}
    </div>`;
  }).join("");
}

function toggleMenuCheck(ci, ni) {
  const name = MENU[Object.keys(MENU)[ci]][ni];
  if (menuChecked.has(name)) menuChecked.delete(name); else menuChecked.add(name);
}
window.toggleMenuCheck = toggleMenuCheck;

async function saveChecked(ci) {
  const cat = Object.keys(MENU)[ci];
  const items = getItems();
  MENU[cat].forEach(n => {
    if (menuChecked.has(n) && !items.some(i => i.name.toLowerCase() === n.toLowerCase())) {
      const mi = menuInfo[n] || {};
      items.push({ id: Date.now() + (itemCounter++), name: n, category: cat, checked: false, serving: mi.serving || "", price: mi.price || "" });
    }
    menuChecked.delete(n);
  });
  await saveLists();
  renderList();
}
window.saveChecked = saveChecked;

function toggleCat(ci) {
  const cat = Object.keys(MENU)[ci];
  if (openCats.has(cat)) openCats.delete(cat); else openCats.add(cat);
  openItem = null;
  renderList();
}
window.toggleCat = toggleCat;

async function saveMenuInfo() {
  if (!openItem) return;
  const serving = document.getElementById("mi_serving").value.trim();
  const price = document.getElementById("mi_price").value.trim();
  if (serving || price) menuInfo[openItem] = { serving, price };
  else delete menuInfo[openItem];
  openItem = null;
  await saveLists();
  renderList();
}
window.saveMenuInfo = saveMenuInfo;

/* =========================
   ADD ITEMS
   ========================= */
function addItem(name, category, serving, price) {
  const user = auth.currentUser;
  if (!user) return;

  const items = getItems();
  if (items.some(i => i.name.toLowerCase() === name.toLowerCase())) return Promise.resolve();

  items.push({
    id: Date.now() + (itemCounter++),
    name,
    category: mode === 'shopping' ? '' : (category || guessCategory(name)),
    checked: false,
    serving: serving || "",
    price: price || ""
  });

  return saveLists().then(() => renderList());
}
window.addItem = addItem;

function addItems() {
  const input = document.getElementById("textInput");
  const name = input.value.trim();
  if (!name) return;
  const sv = document.getElementById("servingInput"), pr = document.getElementById("priceInput");
  addItem(name, undefined, sv.value.trim(), pr.value.trim());
  input.value = ""; sv.value = ""; pr.value = "";
  show("entryFields", false);
}
window.addItems = addItems;

document.addEventListener("keydown", e => {
  if (e.key === "Enter" && document.activeElement &&
      document.activeElement.id === "textInput") addItems();
});

function pickMenu(ci, ni) {
  const cat = Object.keys(MENU)[ci];
  const name = MENU[cat][ni];
  openItem = (openItem === name) ? null : name;   // tapping again closes the fields
  renderList();
}
window.pickMenu = pickMenu;

document.getElementById("textInput").addEventListener("input", e => {
  show("entryFields", e.target.value.trim() !== "");
});

function toggleEdit() {
  commitPending();
  editMode = !editMode;
  editField = null;
  renderList();
}
window.toggleEdit = toggleEdit;

const listEl = document.getElementById("grocery-list");

/* saves a box that is showing but was never focused (so no keyboard came up and no blur will fire) */
function commitPending() {
  const inp = listEl.querySelector(".edit-in");
  if (!inp || !editField) return;
  const item = findItem(inp.dataset.id);
  const val = inp.value.trim();
  if (item) {
    if (inp.dataset.field === "name") { if (val) item.name = val; }
    else item[inp.dataset.field] = val;
  }
  editField = null;
  saveLists();
}

/* first tap only shows the box (no keyboard); tapping the box itself brings up the keyboard */
listEl.addEventListener("click", e => {
  const t = e.target.closest(".edit-tap");
  if (!t) return;
  commitPending();
  editField = { id: Number(t.dataset.id), field: t.dataset.field };
  renderList();
});

function commitEdit(inp) {
  if (!editField) return;
  const item = findItem(inp.dataset.id);
  const val = inp.value.trim();
  if (item) {
    if (inp.dataset.field === "name") { if (val) item.name = val; }
    else item[inp.dataset.field] = val;
  }
  editField = null;
  saveLists();
  renderList();
}
listEl.addEventListener("focusout", e => {
  if (e.target.classList && e.target.classList.contains("edit-in")) commitEdit(e.target);
});
listEl.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.classList && e.target.classList.contains("edit-in")) e.target.blur();
});

function toggleMenu() {
  menuOpen = !menuOpen;
  renderList();
}
window.toggleMenu = toggleMenu;

function voiceInput() {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) return;
  const recognition = new Rec();
  recognition.lang = 'en-US';
  recognition.start();

  recognition.onresult = function(event) {
    const transcript = event.results[0][0].transcript;
    document.getElementById("textInput").value = transcript;
  };

  recognition.onerror = function(event) {
    console.error("Voice error:", event.error);
  };
}
window.voiceInput = voiceInput;

/* =========================
   REMOVE / CHECK / CLEAR
   ========================= */
async function removeItem(id) {
  itemHolders().forEach(h => h.set(h.get().filter(i => i.id !== id)));

  await saveLists();
  renderList();
}
window.removeItem = removeItem;

async function toggleCheck(id) {
  const item = findItem(id);
  if (item) item.checked = !item.checked;

  await saveLists();
  renderList();
}
window.toggleCheck = toggleCheck;

async function clearChecked() {
  itemHolders().forEach(h => h.set(h.get().filter(i => !i.checked)));
  await saveLists();
  renderList();
}
window.clearChecked = clearChecked;

/* =========================
   SAVE LIST UI
   ========================= */
function saveCurrentList() {
  show("saveListContainer", true);
  document.getElementById("saveListNameInput").focus();
}
window.saveCurrentList = saveCurrentList;

async function confirmSaveList() {
  const input = document.getElementById("saveListNameInput");
  const name = input.value.trim();
  if (!name) return;

  groceryLists[name] = JSON.parse(JSON.stringify(groceryLists[activeListName] || []));
  tree[name] = JSON.parse(JSON.stringify(rootNode()));
  activeListName = name;
  viewPath = [];

  await saveLists();

  input.value = "";
  show("saveListContainer", false);

  renderList();
}
window.confirmSaveList = confirmSaveList;

/* =========================
   SAVED LISTS VIEW
   ========================= */
function toggleSavedLists() {
  showingSavedLists = !showingSavedLists;
  renderList();
}
window.toggleSavedLists = toggleSavedLists;

async function loadList(i) {
  activeListName = Object.keys(groceryLists)[i];
  viewPath = []; addingSub = false;
  showingSavedLists = false;

  await saveLists();
  renderList();
}
window.loadList = loadList;

async function deleteList(i) {
  const name = Object.keys(groceryLists)[i];
  delete groceryLists[name];
  delete tree[name];

  if (activeListName === name) {
    activeListName = Object.keys(groceryLists)[0] || "Default";
  }

  await saveLists();
  renderList();
}
window.deleteList = deleteList;

function renderSavedListsPanel() {
  const names = Object.keys(groceryLists);

  return `
    <div>
      <h2 class="group-title" style="margin-bottom:10px">Saved Lists</h2>
      ${names.map((name, i) => `
        <div class="saved-row">
          <button class="open-list" onclick="loadList(${i})">
            ${esc(name)} - (${groceryLists[name].length} items)
          </button>
          <button class="remove-btn" onclick="deleteList(${i})" aria-label="Delete ${esc(name)}">${X_SVG}</button>
        </div>
      `).join("")}
    </div>
  `;
}

/* =========================
   LISTS INSIDE LISTS
   ========================= */
function renderCrumbs() {
  const box = document.getElementById("crumbs");
  if (!viewPath.length || locked || showingSavedLists) { box.classList.add("hidden"); return; }
  let n = rootNode();
  let html = `<button onclick="openPath(0)">${esc(LABELS[mode].list)}</button>`;
  viewPath.forEach((id, k) => {
    n = (n.children || []).find(x => x.id === id) || n;
    html += `<span class="sep">›</span>` + (k === viewPath.length - 1
      ? `<span class="here">${esc(n.name)}</span>`
      : `<button onclick="openPath(${k + 1})">${esc(n.name)}</button>`);
  });
  box.innerHTML = html;
  box.classList.remove("hidden");
}
function openPath(k) { viewPath = viewPath.slice(0, k); addingSub = false; editMode = false; renderList(); window.scrollTo(0, 0); }
window.openPath = openPath;
function openSub(id) { viewPath.push(id); addingSub = false; editMode = false; renderList(); window.scrollTo(0, 0); }
window.openSub = openSub;
function addSubList() {
  if (mode === "shopping") { plusTap("root"); return; }
  addingSub = true; renderList();
  const i = document.getElementById("subInput"); if (i) i.focus();
}
window.addSubList = addSubList;
function cancelSub() { addingSub = false; renderList(); }
window.cancelSub = cancelSub;
async function confirmSub() {
  const i = document.getElementById("subInput");
  const name = i ? i.value.trim() : "";
  if (!name) return;
  curNode().children.push({ id: Date.now() + (itemCounter++), name, items: [], children: [] });
  addingSub = false;
  await saveLists();
  renderList();
}
window.confirmSub = confirmSub;
async function removeSub(id) {
  const par = mode === "shopping" ? parentOf(id) : curNode();
  if (!par) return;
  const k = par.children.find(x => x.id === id);
  if (!k) return;
  if (countAll(k) && !confirm('Remove "' + k.name + '" and everything inside it?')) return;
  par.children = par.children.filter(x => x.id !== id);
  await saveLists();
  renderList();
}
window.removeSub = removeSub;

/* =========================
   SHOPPING LIST: every list is a title with its own +
   ========================= */
let plusFor = null;   // which title's + is open: "root" or a list id
let plusKind = null;  // null (choosing), "item" or "list"

function itemHolders() {
  if (mode !== "shopping") return [{ get: () => getItems(), set: a => setItems(a) }];
  if (!groceryLists[activeListName]) groceryLists[activeListName] = [];
  const out = [{ get: () => groceryLists[activeListName], set: a => { groceryLists[activeListName] = a; } }];
  (function walk(n) {
    (n.children || []).forEach(c => {
      if (!c.items) c.items = [];
      out.push({ get: () => c.items, set: a => { c.items = a; } });
      walk(c);
    });
  })(rootNode());
  return out;
}
function allItems() { return itemHolders().reduce((t, h) => t.concat(h.get()), []); }
function findItem(id) {
  for (const h of itemHolders()) {
    const f = h.get().find(i => String(i.id) === String(id));
    if (f) return f;
  }
  return null;
}
function findNode(key) {
  if (key === "root") return null;
  let hit = null;
  (function walk(n) { (n.children || []).forEach(c => { if (String(c.id) === String(key)) hit = c; walk(c); }); })(rootNode());
  return hit;
}
function parentOf(id) {
  let hit = null;
  (function walk(n) { (n.children || []).forEach(c => { if (c.id === id) hit = n; walk(c); }); })(rootNode());
  return hit;
}

function plusPanel(key) {
  if (plusFor !== key) return "";
  const cancel = `<button class="remove-btn" onclick="plusCancel()" aria-label="Cancel">${X_SVG}</button>`;
  if (!plusKind) {
    return `<div class="rows plus-panel"><div class="row sub-add">
      <button class="btn-dark" onclick="plusPick('item')">Add item</button>
      <button class="btn-dark" onclick="plusPick('list')">Add list</button>
      ${cancel}</div></div>`;
  }
  return `<div class="rows plus-panel"><div class="row sub-add">
    <input id="plusInput" class="text-input" placeholder="${plusKind === "list" ? "Title of the new list" : "Name of the item"}" aria-label="Name" onkeydown="if(event.key==='Enter'){event.stopPropagation();plusConfirm();}">
    <button class="btn-dark" onclick="plusConfirm()">Add</button>
    ${cancel}</div></div>`;
}
function plusTap(key) { plusFor = String(key); plusKind = null; renderList(); }
window.plusTap = plusTap;
function plusPick(k) { plusKind = k; renderList(); const i = document.getElementById("plusInput"); if (i) i.focus(); }
window.plusPick = plusPick;
function plusCancel() { plusFor = null; plusKind = null; renderList(); }
window.plusCancel = plusCancel;
async function plusConfirm() {
  const i = document.getElementById("plusInput");
  const name = i ? i.value.trim() : "";
  if (!name || !plusFor) return;
  const node = findNode(plusFor);
  if (plusKind === "list") {
    (node || rootNode()).children.push({ id: Date.now() + (itemCounter++), name, items: [], children: [] });
  } else {
    const arr = node ? (node.items || (node.items = [])) : (groceryLists[activeListName] || (groceryLists[activeListName] = []));
    arr.push({ id: Date.now() + (itemCounter++), name, category: "", checked: false, serving: "", price: "" });
  }
  plusFor = null; plusKind = null;
  await saveLists();
  renderList();
}
window.plusConfirm = plusConfirm;

function itemsBox(arr) {
  if (!arr.length) return "";
  const sorted = [...arr.filter(i => !i.checked), ...arr.filter(i => i.checked)];
  return `<div class="rows">${sorted.map(rowHtml).join("")}</div>`;
}
function nodeHtml(n) {
  const items = n.items || [];
  const done = items.filter(i => i.checked).length;
  return `
    <section class="node">
      <div class="section-head node-head">
        <div class="title-wrap"><h2 class="group-title">${esc(n.name)}</h2>${locked ? "" : `<button class="plus-btn small" onclick="plusTap(${n.id})" aria-label="Add to ${esc(n.name)}">+</button>`}</div>
        <span class="section-count">${editMode && !locked ? `<button class="remove-btn" onclick="removeSub(${n.id})" aria-label="Remove ${esc(n.name)}">${X_SVG}</button>` : `${done} of ${items.length}`}</span>
      </div>
      ${plusPanel(String(n.id))}
      ${!items.length && !(n.children || []).length && plusFor !== String(n.id) ? `<div class="card empty-card node-empty"><p><strong>${esc(n.name)} is empty.</strong> Tap the + beside the title to add an item or a new list.</p></div>` : ""}
      ${itemsBox(items)}
      ${(n.children || []).length ? `<div class="node-kids">${n.children.map(nodeHtml).join("")}</div>` : ""}
    </section>`;
}
function renderShopTree() {
  const root = rootNode();
  const rootItems = groceryLists[activeListName] || [];
  return plusPanel("root") + (rootItems.length ? `<section class="node">${itemsBox(rootItems)}</section>` : "") + root.children.map(nodeHtml).join("");
}

/* =========================
   LOCK
   ========================= */
function toggleLock() {
  locked = !locked;
  renderList();
}
window.toggleLock = toggleLock;

/* =========================
   GROCERY LIST / SHOPPING LIST BUTTONS
   ========================= */
function applyMode() {
  const L = LABELS[mode];
  document.body.classList.toggle("mode-shopping", mode === "shopping");
  const tw = document.querySelector(".title-wrap");
  if (mode === "shopping") document.getElementById("titleSlot").appendChild(tw);
  else document.querySelector(".list-head").prepend(tw);
  document.getElementById("pageTitle").textContent = L.page;
  document.title = L.list;
  document.getElementById("menuBtn").textContent = L.menu;
  document.querySelector(".list-title").textContent = L.list;
  document.querySelectorAll(".menu-name").forEach(el => { el.textContent = L.menu; });
  document.querySelectorAll("#listTabs button").forEach(b => {
    const on = b.dataset.mode === mode;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", on);
  });
}

async function switchList(next) {
  if (next === mode) return;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   // finish any edit first
  mode = next;
  try { localStorage.setItem("mealplanner_list_mode", mode); } catch (e) {}
  /* hide the other list's information and start this one clean */
  groceryLists = {}; activeListName = "Default"; menuInfo = {}; tree = {}; plusFor = null; plusKind = null; viewPath = []; addingSub = false;
  locked = false; showingSavedLists = false; menuOpen = false; editMode = false; editField = null;
  openCats.clear(); openItem = null; menuChecked.clear();
  document.getElementById("textInput").value = "";
  document.getElementById("saveListContainer").classList.add("hidden");
  applyMode();
  renderList();
  window.scrollTo(0, 0);
  await loadLists();
}
window.switchList = switchList;

document.addEventListener("DOMContentLoaded", () => {
  applyMode();
  renderList();
});

function handleBack() {
  if (viewPath.length) { viewPath.pop(); addingSub = false; editMode = false; renderList(); window.scrollTo(0, 0); return; }
  if (menuOpen) { menuOpen = false; renderList(); window.scrollTo(0, 0); return; }

  const user = auth.currentUser;
  let account = "";
  try { account = localStorage.getItem("mealplanner_account") || ""; } catch (e) {}

  if (account === "full" || (user && user.isFullVersion)) {
    window.location.href = "meal_planner_full.html";
    return;
  }

  window.location.href = "meal_planner_free.html";
}
window.handleBack = handleBack;

/* keep the box being typed in above the on-screen keyboard */
function keepInView() {
  const el = document.activeElement;
  if (el && el.matches && el.matches("input, textarea")) el.scrollIntoView({ block: "center", behavior: "smooth" });
}
document.addEventListener("focusin", () => { setTimeout(keepInView, 350); });
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { setTimeout(keepInView, 100); });
