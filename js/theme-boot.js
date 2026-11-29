/* Classic (non-module) script: runs synchronously in <head> to set the theme before first paint.
   Reads the small localStorage mirror of the theme preference (IndexedDB is the source of truth). */
(function () {
  try {
    var pref = localStorage.getItem('spendly.theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = pref === 'dark' || (pref !== 'light' && prefersDark);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  } catch (e) {
    /* storage unavailable: keep default light theme */
  }
})();
