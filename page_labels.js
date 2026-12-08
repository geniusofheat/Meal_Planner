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
