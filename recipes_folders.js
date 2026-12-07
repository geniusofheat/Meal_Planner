/* ============================================================
   RECIPES MENU FOLDER PAGES — same look and layout as the Shopping List
   and Notepad. A folder holds folders or recipes. Tap a folder to open
   it on its own page (title, crumbs, folder count bar), tap a recipe to
   open the recipe card. Data: cookbook_data (one JSON file per category).
   ============================================================ */
(function () {
  let path = [];   // [cat_id, sub_idx, sub2_idx] — how deep the page is
  let lastRecipePath = null;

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
  const infoOf = (folders, recipes) => [folders ? word(folders, 'folder', 'folders') : '', recipes ? word(recipes, 'recipe', 'recipes') : ''].filter(Boolean).join(' - ') || 'Empty';

  /* what the current page shows: { title, folders:[{name,path,info}], recipes:[{name,args}] } */
  function pageFor(p) {
    if (!p.length) {
      return {
        title: 'Recipes Menu',
        folders: [...CATEGORIES].sort((a, b) => a.label.localeCompare(b.label)).map((c) => {
          const subs = data()[c.id] || [];
          let info = '';
          if (subs.length) {
            if (isFlat(c.id)) info = infoOf(0, (subs[0].recipes || []).length);
            else info = infoOf(subs.length, 0);
          }
          return { name: c.label, path: [c.id], info };
        }),
        recipes: []
      };
    }
    const cat_id = p[0], cat = CATEGORIES.find((c) => c.id === cat_id), subs = data()[cat_id] || [];
    if (p.length === 1) {
      if (isFlat(cat_id)) return { title: cat.label, folders: [], recipes: (subs[0].recipes || []).map((r, i) => ({ name: r.name, args: [cat_id, 0, i, null] })).sort(byName) };
      return {
        title: cat.label,
        folders: subs.map((s, i) => ({ name: s.name, path: [cat_id, i], info: Array.isArray(s.subcategories) ? infoOf(s.subcategories.length, 0) : infoOf(0, (s.recipes || []).length) })).sort(byName),
        recipes: []
      };
    }
    const sub = subs[p[1]] || { name: '', recipes: [] };
    if (p.length === 2) {
      if (Array.isArray(sub.subcategories)) {
        return { title: sub.name, folders: sub.subcategories.map((s2, j) => ({ name: s2.name, path: [cat_id, p[1], j], info: infoOf(0, (s2.recipes || []).length) })).sort(byName), recipes: [] };
      }
      return { title: sub.name, folders: [], recipes: (sub.recipes || []).map((r, i) => ({ name: r.name, args: [cat_id, p[1], i, null] })).sort(byName) };
    }
    const s2 = (sub.subcategories || [])[p[2]] || { name: '', recipes: [] };
    return { title: s2.name, folders: [], recipes: (s2.recipes || []).map((r, i) => ({ name: r.name, args: [cat_id, p[1], i, p[2]] })).sort(byName) };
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

  window.redraw_list = function () {
    const list = $('notes-list'); if (!list) return;
    const pg = pageFor(path), isRoot = !path.length;
    set_header_title(pg.title);
    $('helpBtn').style.display = isRoot ? '' : 'none';
    const desc = $('mainPageDescription'); if (desc) desc.style.display = isRoot ? '' : 'none';
    const c = $('crumbs'); c.classList.toggle('hidden', isRoot); c.innerHTML = isRoot ? '' : crumbsHtml();
    const n = pg.folders.length;
    $('countBar').innerHTML = `<div class="sec-box"><div class="sec-head"><h2 class="group-title">${word(n, 'folder', 'folders')}</h2></div></div>`;
    let html = '';
    if (n) {
      html += `<div class="sec-box"><section class="node"><div class="rows">${pg.folders.map((f) => `
        <div class="row sub-row"><button class="sub-open" onclick="rfGo(${JSON.stringify(f.path).replace(/"/g, '&quot;')})"><span class="row-name">${esc(f.name)}</span><span class="row-info">${f.info}</span><span class="chev" aria-hidden="true">›</span></button></div>`).join('')}</div></section></div>`;
    }
    if (pg.recipes.length) {
      html += `<div class="sec-box"><section class="node"><div class="rows">${pg.recipes.map((r) => `
        <div class="row sub-row"><button class="sub-open" onclick="rfOpen(${r.args.map((a) => JSON.stringify(a)).join(',').replace(/"/g, "'")})"><span class="row-name">${esc(r.name)}</span><span class="chev" aria-hidden="true">›</span></button></div>`).join('')}</div></section></div>`;
    }
    if (!n && !pg.recipes.length) html = `<div class="sec-box"><p class="empty-note">${isRoot ? 'Loading the menu...' : 'Coming soon.'}</p></div>`;
    list.innerHTML = html;
  };

  /* a folder tapped (an array path) or a crumb tapped (a number = how many levels to keep) */
  window.rfGo = function (target) {
    path = Array.isArray(target) ? target : path.slice(0, target);
    window.redraw_list();
    window.scrollTo(0, 0);
  };
  window.rfOpen = function (cat_id, sub_idx, ri, sub2_idx) { open_recipe_view_by_lookup(cat_id, sub_idx, ri, sub2_idx); };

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
    if (path.length) { window.rfGo(path.slice(0, -1)); return; }
    window.location.href = 'meal_planner_full.html';
  };

  /* search: jump to the folder page of the first recipe that matches */
  window.search_cookbook = function () {
    const input = $('search_input'), q = input ? input.value.trim().toLowerCase() : '';
    if (q.length < 2) return;
    const d = data();
    for (const cat_id of Object.keys(d)) {
      const subs = d[cat_id] || [];
      for (let i = 0; i < subs.length; i++) {
        const s = subs[i];
        if (Array.isArray(s.subcategories)) {
          for (let j = 0; j < s.subcategories.length; j++) {
            if ((s.subcategories[j].recipes || []).some((r) => r.name.toLowerCase().includes(q))) { window.rfGo([cat_id, i, j]); return; }
          }
        } else if ((s.recipes || []).some((r) => r.name.toLowerCase().includes(q))) { window.rfGo(isFlat(cat_id) ? [cat_id] : [cat_id, i]); return; }
      }
    }
    const m = $('search_results'); if (m) { m.textContent = 'No recipe found.'; setTimeout(() => { m.textContent = ''; }, 2500); }
  };
  window.search_on_enter = (e) => { if (e.key === 'Enter') window.search_cookbook(); };
})();
