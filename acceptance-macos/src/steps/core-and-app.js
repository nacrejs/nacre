import { assert, caught, caughtAsync, customEventWorks } from '../support.js';

export let willTerminateObserved = false;
let didFinishLaunchingCount = 0;

export function markDidFinishLaunching() {
  didFinishLaunchingCount++;
}

export async function stepCoreAndApp() {
  console.log('--- Core globals & Application ---');
  try {

  // Top-level Web standards
  assert('URL parses https://nacrejs.dev/a/../b', new URL('https://nacrejs.dev/a/../b').pathname, '/b');
  {
    const u = new URL('https://nacrejs.dev/init?page=2#sec');
    u.pathname = '/orders?draft#part';
    assert('URL.pathname encodes ? and #', u.pathname, '/orders%3Fdraft%23part');
    assert('URL.pathname keeps search intact', u.search, '?page=2');
    assert('URL.pathname keeps hash intact', u.hash, '#sec');
    u.port = '99999';
    assert('URL invalid port ignored', u.port, '');
    u.password = 'secret';
    assert('URL password without username', u.href, 'https://:secret@nacrejs.dev/orders%3Fdraft%23part?page=2#sec');
    assert('URL mailto opaque href', new URL('mailto:user@example.com').href, 'mailto:user@example.com');
    assert('URL IDN punycode hostname', new URL('https://bücher.example/a').hostname, 'xn--bcher-kva.example');
    const h = new Headers({ a: '1', b: '2', c: '3' });
    /** @type {string[]} */ const seen = [];
    h.forEach((v, k) => { seen.push(k + '=' + v); if (k === 'a') h.delete('b'); });
    assert('Headers.forEach tolerates mid-iteration delete', seen.join(','), 'a=1,c=3');
  }
  const encoded = new TextEncoder().encode('Nacre');
  assert('TextDecoder decodes UTF-8', new TextDecoder().decode(encoded), 'Nacre');
  const blob = new Blob(['hello ', 'macos'], { type: 'text/plain' });
  assert('Blob.size', blob.size, 11);
  assert('Blob.type', blob.type, 'text/plain');
  assert('Blob.text()', await blob.text(), 'hello macos');
  const sliced = blob.slice(6, 11, 'text/plain');
  assert('Blob.slice().text()', await sliced.text(), 'macos');

  const rand = new Uint8Array(16);
  crypto.getRandomValues(rand);
  assert('crypto.getRandomValues filled 16 bytes', rand.some((b) => b !== 0), true);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  assert('crypto.subtle SHA-256 length', digest.byteLength, 32);

  assert('performance.now() is finite', Number.isFinite(performance.now()), true);
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert('setTimeout resolved', true, true);

  // Application constructor guard & metadata
  assert('new Application() throws TypeError', caught(() => new Application()) instanceof TypeError, true);
  assert('application.bundleIdentifier', application.bundleIdentifier, 'nacre.acceptance.macos');
  assert('application.version', application.version, '0.1.0');
  assert('application.build', application.build, '1');
  assert('typeof application.isActive', typeof application.isActive, 'boolean');
  assert('application.layoutDirection', application.layoutDirection === 'ltr' || application.layoutDirection === 'rtl', true);
  assert('applicationdidfinishlaunching fired once', didFinishLaunchingCount, 1);

  // activationPolicy
  assert('application.activationPolicy default', application.activationPolicy, 'regular');
  const prevPolicy = application.activationPolicy;
  application.activationPolicy = 'accessory';
  assert('application.activationPolicy = accessory', application.activationPolicy, 'accessory');
  application.activationPolicy = prevPolicy;
  assert('application.activationPolicy restored', application.activationPolicy, prevPolicy);
  // @ts-expect-error invalid enum
  application.activationPolicy = 'invalid_policy';
  assert('application.activationPolicy ignores unknown value', application.activationPolicy, prevPolicy);

  // terminatesAfterLastWindowClosed (default false, writable boolean)
  assert('application.terminatesAfterLastWindowClosed default', application.terminatesAfterLastWindowClosed, false);
  application.terminatesAfterLastWindowClosed = true;
  assert('application.terminatesAfterLastWindowClosed = true', application.terminatesAfterLastWindowClosed, true);
  application.terminatesAfterLastWindowClosed = false;
  assert('application.terminatesAfterLastWindowClosed = false', application.terminatesAfterLastWindowClosed, false);
  // @ts-expect-error non-boolean rejected
  assert('terminatesAfterLastWindowClosed rejects non-bool', caught(() => { application.terminatesAfterLastWindowClosed = 1; }) instanceof TypeError, true);

  // application methods & openURL invalid check
  let shouldTerminateCount = 0;
  const blockTerminate = (/** @type {Event} */ e) => {
    shouldTerminateCount++;
    assert('applicationshouldterminate is cancelable', e.cancelable, true);
    e.preventDefault();
  };
  application.addEventListener('applicationshouldterminate', blockTerminate);
  application.terminate();
  assert('applicationshouldterminate fired synchronously on terminate()', shouldTerminateCount, 1);
  application.removeEventListener('applicationshouldterminate', blockTerminate);

  assert('application.openURL invalid resolves false', await application.openURL('not a valid url :::'), false);
  assert('application custom event works', customEventWorks(application, 'custom:test'), 'once');

  // FileSystem smoke test in temporary directory
  const fs = application.fileSystem;
  assert('application.fileSystem.temporary non-empty', typeof fs.temporary === 'string' && fs.temporary.length > 0, true);
  const testFile = fs.temporary + '/nacre-macos-mvp-' + Date.now() + '.txt';
  await fs.writeText(testFile, 'hello-macos');
  assert('fileSystem.exists', await fs.exists(testFile), true);
  assert('fileSystem.readText', await fs.readText(testFile), 'hello-macos');
  await fs.remove(testFile);
  assert('fileSystem.exists after remove', await fs.exists(testFile), false);
  const missingErr = await caughtAsync(() => fs.readText(testFile));
  assert('fileSystem.readText missing rejects NotFoundError', missingErr instanceof DOMException && missingErr.name === 'NotFoundError', true);

  // Storage (NSUserDefaults)
  assert('new NSUserDefaults() throws', caught(() => new /** @type {any} */ (NSUserDefaults)()) instanceof TypeError, true);
  const storage = application.storage;
  const k = 'nacre.macos.mvp.test.' + Date.now();
  storage.set(k, { a: 1, b: 'ok' });
  assert('storage.get object', JSON.stringify(storage.get(k)), JSON.stringify({ a: 1, b: 'ok' }));
  storage.set(k, null);
  assert('storage.get after null remove', storage.get(k), null);
  assert('storage.set undefined throws', caught(() => storage.set(k, undefined)) instanceof TypeError, true);
  assert('storage.set function throws DataCloneError', caught(() => storage.set(k, () => {})) instanceof DOMException, true);
  } catch (err) {
    assert('stepCoreAndApp unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
