/// <reference types="@nacrejs/types/android" />
// Acceptance entry point for core Web standards during the Android C++ bindgen rebuild.

import './steps/console-basics.js';

import { assert, assertStats } from './support.js';
import { stepUrl } from './steps/url.js';
import { stepCrypto } from './steps/crypto.js';
import { stepCryptoSubtle } from './steps/crypto-subtle.js';
import { stepCryptoSubtleDocs } from './steps/crypto-subtle-docs.js';
import { stepCryptoSubtleAsymmetric } from './steps/crypto-subtle-asymmetric.js';
import { stepCryptoSubtleOkp } from './steps/crypto-subtle-okp.js';
import { stepEvents } from './steps/events.js';
import { stepErrors } from './steps/errors.js';
import { stepWebGlobals } from './steps/web-globals.js';
import { stepIntlNumber } from './steps/intl-number.js';
import { stepIntlPlural } from './steps/intl-plural.js';
import { stepIntlDate } from './steps/intl-date.js';
import { stepNormalize } from './steps/normalize.js';
import { stepTimers } from './steps/timers.js';
import { stepPerformance } from './steps/performance.js';
import { stepFetch } from './steps/fetch.js';
import { stepFetchStream } from './steps/fetch-stream.js';
import { stepWebSocket } from './steps/websocket.js';
import { stepErrorEvents } from './steps/error-events.js';
import { stepRejectionHandled } from './steps/rejection-handled.js';
import { stepBlobSlice } from './steps/blob-slice.js';
import { stepApp } from './steps/app.js';
import { stepView } from './steps/view.js';
import { stepTouch } from './steps/touch.js';
import { stepDrawing } from './steps/drawing.js';
import { stepBiometric } from './steps/biometric.js';
import { stepWidgets } from './steps/widgets.js';
import { stepSystem } from './steps/system.js';
import { stepLists } from './steps/lists.js';
import { stepListExtras } from './steps/list-extras.js';
import { stepTextExtras } from './steps/text-extras.js';
import { stepContentShare } from './steps/content-share.js';
import { stepModulesAutofill, watchNativeModules } from './steps/modules-autofill.js';
import { stepNotificationsLocation } from './steps/notifications-location.js';
import { stepMedia, stepTakePicture } from './steps/media.js';
import { stepAccessibility, stepAccessibilityTalkBack } from './steps/accessibility.js';
import { stepWebView } from './steps/webview.js';
import { stepStorage } from './steps/storage.js';
import { stepBuild } from './steps/build.js';
import { stepClipboard } from './steps/clipboard.js';
import { stepToast } from './steps/toast.js';
import { stepPermissions } from './steps/permissions.js';
import { stepFileSystem } from './steps/filesystem.js';
import { stepKeyStore } from './steps/keystore.js';
import { stepScreenshot } from './steps/screenshot.js';
import { stepWindow } from './steps/window.js';
import { stepAnimation } from './steps/animation.js';
import { stepInsetsAnimation } from './steps/insets-animation.js';
import { stepImage } from './steps/image.js';

/** @typedef {{ assert: typeof assert, activity?: Activity }} StepContext */
/** @type {StepContext} */
const ctx = { assert };

let topLevelFinished = false;

/** @param {string} name @param {() => unknown} fn */
const run = (name, fn) => {
  try {
    fn();
  } catch (err) {
    console.log('  ✗ 步骤 ' + name + ' 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
};

/** @param {string} name @param {() => Promise<unknown>} fn */
const runAsync = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    console.log('  ✗ 步骤 ' + name + ' 中途抛了，它后面的断言没跑: ' +
                (err instanceof Error ? err.message : String(err)));
  }
};

run('stepUrl', () => stepUrl(ctx));
run('stepCrypto', () => stepCrypto(ctx));
run('stepEvents', () => stepEvents(ctx));
run('stepErrors', () => stepErrors(ctx));
run('stepWebGlobals', () => stepWebGlobals(ctx));
run('stepIntlNumber', () => stepIntlNumber(ctx));
run('stepIntlPlural', () => stepIntlPlural(ctx));
run('stepIntlDate', () => stepIntlDate(ctx));
run('stepNormalize', () => stepNormalize(ctx));
run('stepTimers', () => stepTimers(ctx));
run('stepPerformance', () => stepPerformance(ctx));
run('stepWebSocket', () => stepWebSocket(ctx));

run('activities', () => {
  const list = application.activities;
  assert('main.js 顶层执行时 application.activities 是空数组', Array.isArray(list) && list.length === 0, true);
});

const created = new Promise((resolve) => {
  const timer = setTimeout(() => resolve(null), 5000);
  application.addEventListener('activitycreate', (e) => {
    clearTimeout(timer);
    assert('第一个 activitycreate 在 main.js 的顶层跑完之后才来', topLevelFinished, true);
    assert('activitycreate 携带 Activity 实例', e.activity instanceof Activity, true);
    watchNativeModules();
    resolve(e.activity);
  }, { once: true });
});

const coreAsyncDone = (async () => {
  const activity = await created;
  if (activity) ctx.activity = activity;
  await runAsync('stepApp', () => stepApp(ctx));
  await runAsync('stepView', () => stepView(ctx));
  await runAsync('stepTouch', () => stepTouch(ctx));
  await runAsync('stepDrawing', () => stepDrawing(ctx));
  await runAsync('stepBiometric', () => stepBiometric(ctx));
  await runAsync('stepWidgets', () => stepWidgets(ctx));
  await runAsync('stepSystem', () => stepSystem(ctx));
  await runAsync('stepLists', () => stepLists(ctx));
  await runAsync('stepListExtras', () => stepListExtras(ctx));
  await runAsync('stepTextExtras', () => stepTextExtras(ctx));
  await runAsync('stepContentShare', () => stepContentShare(ctx));
  await runAsync('stepModulesAutofill', () => stepModulesAutofill(ctx));
  await runAsync('stepStorage', () => stepStorage(ctx));
  await runAsync('stepBuild', () => stepBuild(ctx));
  await runAsync('stepClipboard', () => stepClipboard(ctx));
  await runAsync('stepToast', () => stepToast(ctx));
  await runAsync('stepAnimation', () => stepAnimation(ctx));
  await runAsync('stepInsetsAnimation', () => stepInsetsAnimation(ctx));
  await runAsync('stepImage', () => stepImage(ctx));
  await runAsync('stepScreenshot', () => stepScreenshot(ctx));
  await runAsync('stepWindow', () => stepWindow(ctx));
  await runAsync('stepMedia', () => stepMedia(ctx));
  await runAsync('stepPermissions', () => stepPermissions(ctx));
  await runAsync('stepTakePicture', () => stepTakePicture(ctx));
  await runAsync('stepNotificationsLocation', () => stepNotificationsLocation(ctx));
  await runAsync('stepAccessibility', () => stepAccessibility(ctx));
  await runAsync('stepWebView', () => stepWebView(ctx));
  await runAsync('stepFileSystem', () => stepFileSystem(ctx));
  await runAsync('stepKeyStore', () => stepKeyStore(ctx));
  await runAsync('stepFetch', () => stepFetch(ctx));
  await runAsync('stepFetchStream', () => stepFetchStream(ctx));
  await runAsync('stepBlobSlice', () => stepBlobSlice(ctx));
  await runAsync('stepCryptoSubtle', () => stepCryptoSubtle(ctx));
  await runAsync('stepCryptoSubtleDocs', () => stepCryptoSubtleDocs(ctx));
  await runAsync('stepCryptoSubtleAsymmetric', () => stepCryptoSubtleAsymmetric(ctx));
  await runAsync('stepCryptoSubtleOkp', () => stepCryptoSubtleOkp(ctx));
  await runAsync('stepErrorEvents', () => stepErrorEvents(ctx));
  await runAsync('stepRejectionHandled', () => stepRejectionHandled(ctx));
  await runAsync('stepAccessibilityTalkBack', () => stepAccessibilityTalkBack(ctx));
})();

let seen = assertStats().asserts;
let calm = 0;
const tick = () => {
  const now = assertStats().asserts;
  calm = now === seen ? calm + 1 : 0;
  seen = now;
  if (calm < 5) { setTimeout(tick, 1000); return; }
  console.log('[acceptance] done ' + JSON.stringify(assertStats()));
};

coreAsyncDone.then(() => { setTimeout(tick, 1000); });
topLevelFinished = true;
