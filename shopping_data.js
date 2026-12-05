/* ============================================================
   SHOPPING DATA — shared by the Shopping List and Grocery Menu tools
   Firestore: users/{uid}/shoppingData/main  =  { root }
   root = { id, name: "Shopping List", items: [...], children: [ same shape, nested without limit ] }
   item = { id, name, category, checked, serving, price }
   ============================================================ */
import { auth, db } from './firebase_config.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

export const ROOT_NAME = 'Shopping List';
let counter = 0;
export function newId() { return Date.now() * 1000 + (counter++ % 1000); }
export function newNode(name) { return { id: newId(), name, items: [], children: [] }; }

export function normalize(n) {
  n.items = Array.isArray(n.items) ? n.items : [];
  n.children = Array.isArray(n.children) ? n.children : [];
  n.children.forEach(normalize);
  return n;
}

function ref(uid) { return doc(db, 'users', uid, 'shoppingData', 'main'); }

export async function waitForUser() {
  if (auth.authStateReady) await auth.authStateReady();
  return auth.currentUser;
}

/* reads the whole tree; understands the older shape { lists, tree, activeListName } too */
export async function loadRoot() {
  const user = await waitForUser();
  if (!user) return null;
  const snap = await getDoc(ref(user.uid));
  let root;
  if (snap.exists()) {
    const d = snap.data();
    if (d.root) root = d.root;
    else {
      const name = d.activeListName || 'Default';
      const t = d.tree && d.tree[name];
      root = { id: 0, name: ROOT_NAME, items: (d.lists && d.lists[name]) || [], children: (t && t.children) || [] };
    }
  } else {
    root = { id: 0, name: ROOT_NAME, items: [], children: [] };
  }
  root.name = ROOT_NAME;
  return normalize(root);
}

export async function saveRoot(root) {
  const user = await waitForUser();
  if (!user) return false;
  await setDoc(ref(user.uid), { root });
  return true;
}

export function priceNumber(p) {
  const n = parseFloat(String(p || '').replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
}
export function totalOf(node) {
  return node.items.reduce((t, i) => t + priceNumber(i.price), 0) + node.children.reduce((t, c) => t + totalOf(c), 0);
}
/* a price is saved with its $ sign: 3.5 -> $3.50 (empty stays empty) */
export function fmtPrice(p) {
  const t = String(p || '').trim();
  if (!t || t === '$') return '';
  const n = parseFloat(t.replace(/[^0-9.]/g, ''));
  return isNaN(n) ? t : '$' + n.toFixed(2);
}
export function money(n) { return '$' + n.toFixed(2); }

/* finds (or makes) the list called "Grocery List" for a chosen list and returns it */
export function groceryListFor(target) {
  if (target.name.trim().toLowerCase() === 'grocery list') return target;
  let g = target.children.find(c => c.name.trim().toLowerCase() === 'grocery list');
  if (!g) { g = newNode('Grocery List'); g.kind = 'glist'; target.children.push(g); }
  return g;
}
