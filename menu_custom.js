/* ============================================================
   MENU CUSTOM — folders and recipes the user adds to the Recipes Menu.
   Saved on this device (localStorage 'mealplanner_menu_custom'):
     { folders:[{id,name,parent}], recipes:[{folder,recipe}] }
   A folder key is: '' (the Recipes Menu itself), 'meats/1/3' (built-in,
   by position), or 'c<id>' (a folder the user made).
   ============================================================ */
(function () {
  const KEY = 'mealplanner_menu_custom';
  window.MENU_CATEGORIES = [
    ['beverages', 'Beverages'], ['beans_and_legumes', 'Beans & Legumes'], ['breads_and_grains', 'Breads & Grains'],
    ['desserts', 'Desserts'], ['hard_and_soft_candy', 'Hard & Soft Candy'], ['meats', 'Meats'], ['pastas', 'Pastas'],
    ['pickles_and_preserves', 'Pickles & Preserves'], ['salads', 'Salads'], ['soups_and_stews', 'Soups & Stews'],
    ['vegetables', 'Vegetable Dishes'], ['side_dishes', 'Side Dishes'], ['snacks', 'Snacks']
  ];
  const M = window.MenuCustom = {};
  M.load = function () {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    if (!d || typeof d !== 'object') d = {};
    if (!Array.isArray(d.folders)) d.folders = [];
    if (!Array.isArray(d.recipes)) d.recipes = [];
    return d;
  };
  M.save = function (d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } };
  M.isCustom = (k) => /^c\d+$/.test(String(k));
  M.keyOfPath = (p) => (!p.length ? '' : (M.isCustom(p[p.length - 1]) ? p[p.length - 1] : p.join('/')));
  M.pathOfKey = function (key, d) {
    d = d || M.load();
    if (!key) return [];
    if (M.isCustom(key)) { const f = d.folders.find((x) => 'c' + x.id === key); return f ? M.pathOfKey(f.parent, d).concat([key]) : []; }
    return key.split('/').map((x, i) => (i === 0 ? x : Number(x)));
  };
  M.addFolder = function (parentKey, name) {
    const d = M.load(), id = Date.now();
    d.folders.push({ id, name, parent: parentKey });
    M.save(d); return 'c' + id;
  };
  M.addRecipe = function (folderKey, recipe) { const d = M.load(); d.recipes.push({ folder: folderKey, recipe }); return M.save(d); };

  /* every folder: { key, name, trail } — built-in ones from the loaded JSON plus the user's own */
  M.allFolders = function () {
    const out = [], data = window.cookbook_json_data || {}, d = M.load();
    window.MENU_CATEGORIES.forEach(([cat, label]) => {
      out.push({ key: cat, name: label, trail: label });
      (data[cat] || []).forEach((s, i) => {
        const flat = (data[cat].length === 1 && !s.subcategories && s.name.trim().toLowerCase() === label.toLowerCase());
        if (!flat) out.push({ key: cat + '/' + i, name: s.name, trail: label + ' › ' + s.name });
        (s.subcategories || []).forEach((s2, j) => out.push({ key: cat + '/' + i + '/' + j, name: s2.name, trail: label + ' › ' + s.name + ' › ' + s2.name }));
      });
    });
    const trailOf = (f) => { const p = f.parent ? out.find((o) => o.key === f.parent) || (d.folders.find((x) => 'c' + x.id === f.parent) && { trail: trailOfCustom(f.parent) }) : null; return (p ? p.trail + ' › ' : '') + f.name; };
    const trailOfCustom = (k) => { const f = d.folders.find((x) => 'c' + x.id === k); return f ? trailOf(f) : ''; };
    d.folders.forEach((f) => out.push({ key: 'c' + f.id, name: f.name, trail: trailOf(f) }));
    return out;
  };
  const norm = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');
  const sing = (s) => s.replace(/ies$/, 'y').replace(/(?:es|s)$/, '');
  /* "beef" -> Meats › Beef ; "meat" -> Meats */
  M.findFolder = function (typed) {
    const t = norm(typed); if (!t) return null;
    const all = M.allFolders();
    return all.find((f) => norm(f.name) === t) || all.find((f) => sing(norm(f.name)) === sing(t)) ||
      all.find((f) => norm(f.name).startsWith(t) && t.length >= 3) || null;
  };
})();
