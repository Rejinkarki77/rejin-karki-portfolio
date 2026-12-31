/* Set the saved theme before first paint to avoid a flash (defaults to light Warm Ivory palette). */
(function () {
  try {
    var saved = localStorage.getItem('rk-theme');
    if (saved === 'dark' || saved === 'light') document.documentElement.setAttribute('data-theme', saved);
  } catch (e) {}
})();
