// Saves the whole game on this device the first time it is opened, so it plays with no signal.
(() => {
  const el = document.getElementById('ready'), tell = t => { el.textContent = t; el.hidden = !t; };
  const kept = 'Saved for offline play.';
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return tell('This browser can\u2019t save the game for offline play. Try Safari.');
  // a newer version has been saved: switch to it at once if nobody is playing yet, otherwise next time
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (G.mode === 'title' && $('modal').hidden) location.reload(); });
  if (navigator.serviceWorker.controller) tell(navigator.onLine ? kept : 'Playing offline.'); else tell('Saving the game for offline play\u2026');
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update().catch(() => { }); return navigator.serviceWorker.ready; }).then(() => { if (navigator.onLine) tell(kept); }).catch(() => { if (navigator.serviceWorker.controller) return; tell('Could not save the game for offline play. Check the signal and open this page again.'); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
})();
