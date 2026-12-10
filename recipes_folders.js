/* ============================================================
   RECIPES MENU FOLDER PAGES — same look and layout as the Shopping List
   and Notepad. A folder holds folders or recipes. Tap a folder to open
   it on its own page (title, crumbs, folder count bar), tap a recipe to
   open the recipe card. Data: cookbook_data (one JSON file per category).
   ============================================================ */
(function () {
  let path = [];   // [cat_id, sub_idx, sub2_idx] — how deep the page is
  let addOpen = false, addKind = null;
  const X_SVG = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';

  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byName = (a, b) => a.name.localeCompare(b.name);
  const data = () => window.cookbook_json_data || {};

  /* a category whose only subfolder repeats its own name: list the recipes straight away */
  function isFlat(cat_id) {
    const cat = CATEGORIES.find((c) => c.id === cat_id), subs = data()[cat_id] || [];
    return !!cat && subs.length === 1 && !subs[0].subcategories &&
      subs[0].name.trim().toLowerCase() === cat.label.trim().toLowerCase();
  }
  const countOf = (n) => (n.folders ? n.folders.length : 0);
  const word = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const infoOf = (folders, recipes) => word(folders, 'folder', 'folders') + ', ' + word(recipes, 'recipe', 'recipes');   // always both: "0 folders, 0 recipes"

  /* what the current page shows: { title, folders:[{name,path,info}], recipes:[{name,args}] } */
  function builtPage(p) {
    if (!p.length) {
      return {
        title: 'Recipes Menu',
        folders: [...CATEGORIES].sort((a, b) => a.label.localeCompare(b.label)).map((c) => {
          const subs = data()[c.id] || [];
          let nf = 0, nr = 0;
          if (subs.length) {
            if (isFlat(c.id)) { nr = (subs[0].recipes || []).length; } else nf = subs.length;
          }
          return { name: c.label, path: [c.id], nf, nr };
        }),
        recipes: []
      };
    }
    const cat_id = p[0], cat = CATEGORIES.find((c) => c.id === cat_id), subs = data()[cat_id] || [];
    if (p.length === 1) {
      if (isFlat(cat_id)) return { title: cat.label, folders: [], recipes: (subs[0].recipes || []).map((r, i) => ({ name: r.name, args: [cat_id, 0, i, null] })).sort(byName) };
      return {
        title: cat.label,
        folders: subs.map((s, i) => ({ name: s.name, path: [cat_id, i], nf: Array.isArray(s.subcategories) ? s.subcategories.length : 0, nr: Array.isArray(s.subcategories) ? 0 : (s.recipes || []).length })).sort(byName),
        recipes: []
      };
    }
    const sub = subs[p[1]] || { name: '', recipes: [] };
    if (p.length === 2) {
      if (Array.isArray(sub.subcategories)) {
        return { title: sub.name, folders: sub.subcategories.map((s2, j) => ({ name: s2.name, path: [cat_id, p[1], j], nf: 0, nr: (s2.recipes || []).length })).sort(byName), recipes: [] };
      }
      return { title: sub.name, folders: [], recipes: (sub.recipes || []).map((r, i) => ({ name: r.name, args: [cat_id, p[1], i, null] })).sort(byName) };
    }
    const s2 = (sub.subcategories || [])[p[2]] || { name: '', recipes: [] };
    return { title: s2.name, folders: [], recipes: (s2.recipes || []).map((r, i) => ({ name: r.name, args: [cat_id, p[1], i, p[2]] })).sort(byName) };
  }

  /* the page = the built-in folders and recipes plus what the user added */
  function pageFor(p) {
    const M = window.MenuCustom, d = M.load(), key = M.keyOfPath(p);
    let pg;
    if (p.length && M.isCustom(p[p.length - 1])) {
      const f = d.folders.find((x) => 'c' + x.id === p[p.length - 1]);
      pg = { title: f ? f.name : '', folders: [], recipes: [] };
    } else pg = builtPage(p);
    d.folders.filter((f) => f.parent === key).forEach((f) => pg.folders.push({ name: f.name, path: p.concat(['c' + f.id]), nf: 0, nr: 0 }));
    pg.folders.forEach((f) => {
      const k = M.keyOfPath(f.path);
      f.info = infoOf((f.nf || 0) + d.folders.filter((x) => x.parent === k).length, (f.nr || 0) + d.recipes.filter((x) => x.folder === k).length);
    });
    pg.folders.sort(byName);
    d.recipes.forEach((x, i) => { if (x.folder === key) pg.recipes.push({ name: x.recipe.name, custom: i }); });
    pg.recipes.sort(byName);
    pg.key = key;
    return pg;
  }

  /* the crumbs line: Recipes Menu › Meats › Seafood */
  function crumbsHtml() {
    let h = `<button onclick="rfGo(0)">Recipes Menu</button>`;
    path.forEach((_, k) => {
      const t = pageFor(path.slice(0, k + 1)).title;
      h += `<span class="sep">›</span>` + (k === path.length - 1 ? `<span class="here">${esc(t)}</span>` : `<button onclick="rfGo(${k + 1})">${esc(t)}</button>`);
    });
    return h;
  }

  /* every recipe in the menu: built-in ones plus the ones the user added */
  function totalRecipes() {
    let t = 0;
    CATEGORIES.forEach((c) => (data()[c.id] || []).forEach((s) => {
      t += (s.recipes || []).length;
      (s.subcategories || []).forEach((s2) => { t += (s2.recipes || []).length; });
    }));
    try { t += window.MenuCustom.load().recipes.length; } catch (e) {}
    return t;
  }
  /* main page: folders and total recipes; folder pages: folders, or recipes on the last folder */
  function countText(pg, isRoot) {
    const n = pg.folders.length;
    if (isRoot) return word(n, 'folder', 'folders') + ' - ' + word(totalRecipes(), 'recipe', 'recipes');
    return n || !pg.recipes.length ? word(n, 'folder', 'folders') : word(pg.recipes.length, 'recipe', 'recipes');
  }

  let searchMode = null;      // { q, hits } while the Search Results page is showing
  function searchPage(list) {
    const hits = searchMode.hits;
    set_header_title('Search Results');
    setPageLabel('Folder Name');
    setBackLabel('toolbarBackBtn', 'Recipes Menu');
    $('helpBtn').style.display = 'none';
    const desc = $('mainPageDescription'); if (desc) desc.style.display = 'none';
    const c = $('crumbs'); c.classList.add('hidden'); c.innerHTML = '';
    $('countBar').innerHTML = `<div class="sec-box"><div class="sec-head count-head"><h2 class="group-title">${word(hits.length, 'recipe', 'recipes')} found</h2></div></div>`;
    list.innerHTML = `<div class="sec-box"><section class="node"><div class="rows">${hits.map((h, k) => `<div class="row sub-row"><button class="sub-open" onclick="rfSearchOpen(${k})"><span class="row-name">${esc(h.name)}<small class="row-where">${esc(h.where)}</small></span><span class="chev" aria-hidden="true">›</span></button></div>`).join('')}</div></section></div>`;
  }

  window.redraw_list = function () {
    const list = $('notes-list'); if (!list) return;
    const tl0 = document.querySelector('.title-line'); if (tl0) tl0.style.display = '';
    if (searchMode) { searchPage(list); return; }
    const pg = pageFor(path), isRoot = !path.length;
    set_header_title(pg.title);
    setPageLabel(isRoot ? 'Tool Name' : 'Folder Name');
    setBackLabel('toolbarBackBtn', isRoot ? toolsName() : (path.length > 1 ? pageFor(path.slice(0, -1)).title : 'Recipes Menu'));
    $('helpBtn').style.display = isRoot ? '' : 'none';
    const desc = $('mainPageDescription'); if (desc) desc.style.display = isRoot ? '' : 'none';
    const c = $('crumbs'); c.classList.toggle('hidden', isRoot); c.innerHTML = isRoot ? '' : crumbsHtml();
    const n = pg.folders.length;
    $('countBar').innerHTML = `<div class="sec-box"><div class="sec-head count-head"><h2 class="group-title">${countText(pg, isRoot)}</h2><div class="row-btns"><button class="pill-sm ${addOpen ? 'on' : ''}" onclick="rfAddTap()" aria-label="Add">Add +</button></div></div>${addOpen ? `<div class="setup-in">${addHtml()}</div>` : ''}</div>`;
    if (addOpen && addKind === 'folder') { const i = $('rfName'); if (i) i.focus(); }
    let html = '';
    if (n) {
      html += pg.folders.map((f) => `<div class="sec-box fbar"><div class="sec-head count-head"><div class="head-top"><button class="head-title" onclick="rfGo(${JSON.stringify(f.path).replace(/"/g, '&quot;')})"><span class="group-title">${esc(f.name)}</span><span class="chev" aria-hidden="true">›</span></button></div><div class="bar-count">${f.info}</div></div></div>`).join('');
    }
    if (pg.recipes.length) {
      html += `<div class="sec-box"><section class="node"><div class="rows">${pg.recipes.map((r) => `
        <div class="row sub-row"><button class="sub-open" onclick="${r.custom !== undefined ? 'rfOpenCustom(' + r.custom + ')' : 'rfOpen(' + r.args.map((a) => JSON.stringify(a)).join(',').replace(/"/g, "'") + ')'}"><span class="row-name">${esc(r.name)}</span><span class="chev" aria-hidden="true">›</span></button></div>`).join('')}</div></section></div>`;
    }
    if (!n && !pg.recipes.length) html = `<div class="sec-box"><p class="empty-note">${isRoot ? 'Loading the menu...' : 'Coming soon.'}</p></div>`;
    list.innerHTML = html;
  };

  /* a folder tapped (an array path) or a crumb tapped (a number = how many levels to keep) */
  window.rfGo = function (target) {
    addOpen = false; addKind = null; searchMode = null;
    path = Array.isArray(target) ? target : path.slice(0, target);
    window.redraw_list();
    window.scrollTo(0, 0);
  };
  window.rfOpen = function (cat_id, sub_idx, ri, sub2_idx) { open_recipe_view_by_lookup(cat_id, sub_idx, ri, sub2_idx); };

  /* ---------- Add + : Folder or Recipe ---------- */
  function addHtml() {
    const cancel = `<button class="remove-btn" onclick="rfAddCancel()" aria-label="Cancel">${X_SVG}</button>`;
    if (!addKind) {
      return `<h2 class="setup-title">Setup instructions:</h2><div class="card setup-card"><p class="step-t">Please choose what you would like to add.</p>
        <div class="step-btns"><button class="pill-sm" onclick="rfAddPick('folder')">Folder</button><button class="pill-sm" onclick="rfAddPick('recipe')">Recipe</button>${cancel}</div></div>`;
    }
    return `<h2 class="setup-title">Setup instructions:</h2><div class="card setup-card"><p class="step-t">Please type a name for your new folder and press save.</p>
      <div class="step-input"><input id="rfName" class="text-input" aria-label="Name of your folder"><button class="btn-dark" onclick="rfAddSave()">Save</button>${cancel}</div></div>`;
  }
  window.rfAddTap = () => { addOpen = !addOpen; addKind = null; window.redraw_list(); };
  window.rfAddCancel = () => { addOpen = false; addKind = null; window.redraw_list(); };
  window.rfAddPick = (k) => {
    if (k === 'recipe') { window.location.href = 'my_recipes.html?from=menu&folder=' + encodeURIComponent(window.MenuCustom.keyOfPath(path)); return; }
    addKind = k; window.redraw_list();
  };
  window.rfAddSave = () => {
    const i = $('rfName'), name = i ? i.value.trim() : '';
    if (!name) { if (i) i.focus(); return; }
    window.MenuCustom.addFolder(window.MenuCustom.keyOfPath(path), name);
    addOpen = false; addKind = null; window.redraw_list();
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'rfName') { e.preventDefault(); window.rfAddSave(); } });
  window.rfOpenCustom = (i) => { const x = window.MenuCustom.load().recipes[i]; if (x) open_recipe_view(x.recipe, '', pageFor(path).title); };

  /* opening a recipe: no folder label on the page title, Back says which folder it returns to */
  const baseOpen = window.open_recipe_view;
  window.open_recipe_view = function () {
    baseOpen.apply(this, arguments);
    const tl = document.querySelector('.title-line'); if (tl) tl.style.display = 'none';   // no big page title on a recipe card
    setPageLabel('');
    setBackLabel('toolbarBackBtn', searchMode ? 'Search Results' : pageFor(path).title);
  };

  window.back_to_list = function () {
    $('recipe-editor-view').style.display = 'none';
    $('notes-list-view').style.display = 'block';
    hide_back_btn();
    const srow = $('search-row'); if (srow) srow.style.display = '';
    window.redraw_list();
  };

  /* Back: recipe open -> its folder page; a folder page -> the folder above; the main page -> Tools */
  window.toolbar_back = function () {
    const rv = $('recipe-editor-view');
    if (rv && rv.style.display !== 'none') { window.back_to_list(); return; }
    if (searchMode) { window.rfGo(path); return; }
    if (path.length) { window.rfGo(path.slice(0, -1)); return; }
    window.location.href = 'meal_planner_full.html';
  };

  /* search: an exact name opens that recipe, one match opens it, several matches get a Search Results page */
  const labelOf = (cat_id) => ((CATEGORIES.find((c) => c.id === cat_id) || {}).label) || cat_id;
  window.search_cookbook = function () {
    const input = $('search_input'), q = input ? input.value.trim().toLowerCase().replace(/\s+/g, ' ') : '';
    if (q.length < 2) return;
    const norm = (t) => String(t).toLowerCase().replace(/\s+/g, ' ').trim();
    const hits = [], d = data();
    Object.keys(d).forEach((cat_id) => (d[cat_id] || []).forEach((s, i) => {
      if (Array.isArray(s.subcategories)) {
        s.subcategories.forEach((s2, j) => (s2.recipes || []).forEach((r, ri) => {
          if (norm(r.name).includes(q)) hits.push({ name: r.name, where: s2.name, folder: [cat_id, i, j], args: [cat_id, i, ri, j] });
        }));
      } else {
        (s.recipes || []).forEach((r, ri) => {
          if (norm(r.name).includes(q)) hits.push({ name: r.name, where: isFlat(cat_id) ? labelOf(cat_id) : s.name, folder: isFlat(cat_id) ? [cat_id] : [cat_id, i], args: [cat_id, i, ri, null] });
        });
      }
    }));
    try {
      window.MenuCustom.load().recipes.forEach((x, k) => {
        if (norm(x.recipe.name).includes(q)) { const fp = window.MenuCustom.pathOfKey(x.folder) || []; hits.push({ name: x.recipe.name, where: pageFor(fp).title, folder: fp, custom: k }); }
      });
    } catch (e) { /* no saved recipes */ }
    const openHit = (h) => { window.rfGo(h.folder); if (h.custom !== undefined) window.rfOpenCustom(h.custom); else window.rfOpen.apply(null, h.args); };
    const exact = hits.find((h) => norm(h.name) === q);
    if (exact) { openHit(exact); return; }
    if (hits.length === 1) { openHit(hits[0]); return; }
    if (!hits.length) { const m = $('search_results'); if (m) { m.textContent = 'No recipe found.'; setTimeout(() => { m.textContent = ''; }, 2500); } return; }
    searchMode = { q: input.value.trim(), hits };
    addOpen = false; addKind = null;
    window.redraw_list(); window.scrollTo(0, 0);
  };
  window.rfSearchOpen = (k) => { const h = searchMode && searchMode.hits[k]; if (!h) return; if (h.custom !== undefined) window.rfOpenCustom(h.custom); else window.rfOpen.apply(null, h.args); };
  window.search_on_enter = (e) => { if (e.key === 'Enter') window.search_cookbook(); };
})();
