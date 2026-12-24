// Runs before first paint so a saved theme does not flash. External file: the runtime CSP blocks inline scripts.
(() => {
  let theme;
  try { theme = localStorage.getItem('orbit:theme:v1'); } catch { /* The system preference still applies. */ }
  if (theme !== 'light' && theme !== 'dark') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
})();
