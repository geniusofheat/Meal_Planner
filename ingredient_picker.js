/* ingredient_picker.js — tap ingredients on a recipe card, press Add, and they go on the Shopping List.
   Shared by the Recipes Menu and Favorite Recipes. Save sends the picked ingredients to the Shopping List, where the user taps the folder they belong in (the Grocery List there is made if needed). */

function esc(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* The tip row (sentence + Add button) and the tappable ingredient list, as one block of HTML */
window.ing_picker_html = function (ingredients) {
  const list = (ingredients || []);
  return '<div class="pick-block">' +
    '<div class="pick-row"><span class="pick-tip" data-idle="Press Select, then check the ingredients you would like to add to your Shopping List.">Press Select, then check the ingredients you would like to add to your Shopping List.</span>' +
    '<span class="pick-btns"><button type="button" class="orange-btn pick-main-btn">Select</button></span></div>' +
    '<ul class="ingredients-list pick-list">' +
    list.map(i => '<li class="pick-ing" role="checkbox" aria-checked="false" tabindex="0">' + esc(i) + '</li>').join('') +
    '</ul></div>';
};

function refresh(block) {
  const btn = block.querySelector('.pick-main-btn');
  btn.disabled = false;
  btn.textContent = block.classList.contains('selecting') ? 'Save' : 'Select';
}

function set_selecting(block, on) {
  block.classList.toggle('selecting', on);
  const tip = block.querySelector('.pick-tip');
  tip.textContent = on ? 'Check the ingredients you want, then press Save.' : tip.getAttribute('data-idle');
  if (!on) block.querySelectorAll('.pick-ing').forEach(li => { li.classList.remove('picked', 'added'); li.setAttribute('aria-checked', 'false'); });
  refresh(block);
}

function toggle(li) {
  const block = li.closest('.pick-block');
  if (!block.classList.contains('selecting')) return;
  const on = li.classList.toggle('picked');
  li.setAttribute('aria-checked', on ? 'true' : 'false');
  refresh(block);
}

document.addEventListener('click', async (e) => {
  const li = e.target.closest('.pick-ing');
  if (li) { toggle(li); return; }
  const btn = e.target.closest('.pick-main-btn');
  if (!btn || btn.disabled) return;
  const block = btn.closest('.pick-block');
  if (!block.classList.contains('selecting')) { set_selecting(block, true); return; }
  const tip = block.querySelector('.pick-tip');
  const picked = Array.from(block.querySelectorAll('.pick-ing.picked'));
  if (!picked.length) { set_selecting(block, false); return; }   // nothing checked: just close the checkboxes
  /* the Shopping List asks which folder they belong in: hand the picked ingredients over and open it */
  btn.disabled = true;
  try { localStorage.setItem('mealplanner_pending_add', JSON.stringify(picked.map(li => li.textContent.trim()))); }
  catch (err) { tip.textContent = 'Could not save your picks. Try again.'; refresh(block); return; }
  location.href = 'shopping_list.html';
});

document.addEventListener('keydown', (e) => {
  if ((e.key === ' ' || e.key === 'Enter') && e.target.classList && e.target.classList.contains('pick-ing')) {
    e.preventDefault(); toggle(e.target);
  }
});
