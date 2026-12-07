// ================================================================
//  cloud_sync.js — keeps everything the user creates in their Firebase
//  account, so a new phone gets it all after logging in.
//  Firestore: users/{uid}/appData/{key} = { value: "<json text>", ts: <ms> }
//  Each key is mirrored: a save on the phone is pushed to Firebase (a moment
//  later); on every page load the newer copy wins (the cloud copy is
//  downloaded into the phone when it is newer, and the page reloads once).
// ================================================================
import { auth, db, onAuthStateChanged } from './firebase_config.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const KEYS = [
  'mealplanner_favorites',    // Favorite Recipes and My Recipes
  'mealplanner_menu_custom',  // folders and recipes added to the Recipes Menu
  'cookbook_my_recipes',
  'mealplanner_plan',         // Calendar: planned meals
  'mealplanner_events',       // Calendar: planned events
  'mealplanner_meals',
  'mealplanner_grocery',
  'mealplanner_alarms'        // Timer and Alarm
];
const ts = (k) => k + '__ts';
const rawSet = Storage.prototype.setItem;
let uid = null, applying = false;
const timers = {};

function push(k) {
  if (!uid) return;
  const value = localStorage.getItem(k);
  if (value === null) return;
  setDoc(doc(db, 'users', uid, 'appData', k), { value, ts: Number(localStorage.getItem(ts(k))) || Date.now() })
    .catch((e) => console.error('Cloud save failed for ' + k, e));
}

/* every save of a synced key stamps the time and goes to Firebase */
Storage.prototype.setItem = function (k, v) {
  rawSet.call(this, k, v);
  if (this === localStorage && !applying && KEYS.includes(k)) {
    rawSet.call(this, ts(k), String(Date.now()));
    clearTimeout(timers[k]);
    timers[k] = setTimeout(() => push(k), 800);
  }
};
window.addEventListener('pagehide', () => Object.keys(timers).forEach((k) => { clearTimeout(timers[k]); push(k); delete timers[k]; }));

async function pullAll() {
  let changed = false;
  for (const k of KEYS) {
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'appData', k));
      const cloud = snap.exists() ? snap.data() : null;
      const localVal = localStorage.getItem(k), localTs = Number(localStorage.getItem(ts(k))) || 0;
      if (cloud && cloud.value != null && (cloud.ts || 0) > localTs) {
        if (cloud.value !== localVal) {
          applying = true; rawSet.call(localStorage, k, cloud.value); rawSet.call(localStorage, ts(k), String(cloud.ts || 0)); applying = false;
          changed = true;
        }
      } else if (localVal !== null && (!cloud || localTs > (cloud.ts || 0) || cloud.value !== localVal)) {
        if (!localTs) rawSet.call(localStorage, ts(k), String(Date.now()));
        push(k);
      }
    } catch (e) { console.error('Cloud sync failed for ' + k, e); }
  }
  if (changed) {
    let last = 0; try { last = Number(sessionStorage.getItem('cloudsync_reload')) || 0; } catch (e) {}
    if (Date.now() - last > 15000) {   // once, never in a loop
      try { sessionStorage.setItem('cloudsync_reload', String(Date.now())); } catch (e) {}
      location.reload();
    }
  }
}

let started = false;
onAuthStateChanged(auth, (user) => {
  if (!user || started) return;
  uid = user.uid; started = true;
  pullAll();
});
