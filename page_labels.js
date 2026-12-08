/* shared helpers: what the Back button says, and the label box above the title */
window.toolsName = function () {
  let a = ''; try { a = localStorage.getItem('mealplanner_account') || ''; } catch (e) {}
  return a === 'free' ? 'Your Free Tools' : 'Tools and Features';
};
window.setBackLabel = function (btnOrId, dest) {
  const b = typeof btnOrId === 'string' ? document.getElementById(btnOrId) : btnOrId;
  if (b) b.textContent = '← Back to : ' + dest;
};
window.setPageLabel = function (text) {
  const e = document.getElementById('pageLabel');
  if (e) { e.textContent = text; e.style.display = text ? '' : 'none'; }
};

/* Lock button: green with an open padlock; red with a closed padlock once locked */
window.setLockBtn = function (btn, locked) {
  if (!btn) return;
  const shackle = locked ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V8a4 4 0 0 1 7.5-1.9';
  btn.classList.add('lock-btn');
  btn.classList.toggle('is-locked', !!locked);
  btn.innerHTML = '<svg class="lock-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + shackle + '"/><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/></svg><span>' + (locked ? 'Locked' : 'Unlocked') + '</span>';
};
