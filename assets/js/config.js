/* Set the token address and X link here when they exist. Nothing renders for an empty value. */
window.ANON_CONFIG = { ca: '', x: '' };
try { if (sessionStorage.getItem('anon:seen') || matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('seen'); } catch (e) {}
