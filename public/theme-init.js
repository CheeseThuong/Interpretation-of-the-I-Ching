(function () {
  try {
    var saved = localStorage.getItem('kinhdich_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark');
    }
  } catch (_e) {
    // ignore storage errors
  }
})();

