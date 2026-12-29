application.addEventListener('openurl', (e) => {
  console.log('[relaunch] openurl ' + /** @type {OpenURLEvent} */ (e).url);
});
console.log('[relaunch] started');
