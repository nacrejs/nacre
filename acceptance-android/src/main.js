/// <reference types="@nacrejs/types/android" />
/// <reference types="@nacrejs/android-barcode" />
//
// Entry point of the acceptance tests on Android. The Web standards set (the built-in scripts in
// core/builtin shared by both platforms): console, Event / EventTarget, DOMException and a few Web
// event classes, URL / URLSearchParams / Headers, timers and microtasks, performance, crypto,
// TextEncoder / TextDecoder / atob / btoa / structuredClone, fetch / Request / Response (including
// the response.body stream) / Blob / AbortController, Intl.NumberFormat / Intl.DateTimeFormat /
// toLocale*String / String.prototype.normalize. Plus the basics of activities and views: the
// vertical slice, inheritance in the JS layer, the safe area, the tree of free and attached views.
//
// The Web standards steps are copied from acceptance/src/steps/, minus the parts that need
// application, native classes or web pages (WebView); the assertion names and expected values that
// remain match iOS exactly. The first line of each file says what was removed.
//
// The activity steps start in application's activitycreate: the runtime is created when the App's
// process starts and runs main.js; activities are created by the system afterwards, and when one is
// ready the runtime dispatches activitycreate, which carries the activity. The last step closes the
// activity and opens it again; the new activity also comes from activitycreate, and main.js does
// not run again.
//
// The view groups (appearance, layout, text, images, touch and gestures, scrolling, animation) and
// the App layer follow the general rules for binding classes and run after the activity steps.
//
// The output format is the same as on iOS: one line per assertion ("  ✓ name = value", "  ✗ name =
// …"), and after everything has run one line "[acceptance] done {…}".
//
// Bundling: npm run build  →  dist/main.js (iife, classic script), the "entry" in nacre.config.json

// —— Top level: imported for side effects, run at the top level of the script ——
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
import { stepSlice, onActivityCreate } from './steps/slice.js';
import { stepInheritance } from './steps/inheritance.js';
import { stepSafeArea, watchSafeArea } from './steps/safe-area.js';
import { stepTree } from './steps/tree.js';
import { stepActivityLifecycle } from './steps/activity-lifecycle.js';
import { stepWebSocket } from './steps/websocket.js';
import { stepLayout } from './steps/layout.js';
import { stepAppearance } from './steps/appearance.js';
import { stepText } from './steps/text.js';
import { stepTouch } from './steps/touch.js';
import { stepInput } from './steps/input.js';
import { stepInsetsAnimation } from './steps/insets-animation.js';
import { stepScroll } from './steps/scroll.js';
import { stepList } from './steps/list.js';
import { stepListSpanSnap } from './steps/list-span-snap.js';
import { stepListTouch } from './steps/list-touch.js';
import { stepListDecor } from './steps/list-decor.js';
import { stepListAnimator } from './steps/list-animator.js';
import { stepAnimation } from './steps/animation.js';
import { stepApp, watchApp } from './steps/app.js';
import { stepImage } from './steps/image.js';
import { stepErrorEvents } from './steps/error-events.js';
import { stepRejectionHandled } from './steps/rejection-handled.js';
import { stepBlobSlice } from './steps/blob-slice.js';
import { stepStorage } from './steps/storage.js';
import { stepKeyStore } from './steps/keystore.js';
import { stepFileSystem } from './steps/filesystem.js';
import { stepNativeModules, watchNativeModules } from './steps/native-modules.js';
import { stepRuntimeDispatch } from './steps/runtime-dispatch.js';
import { stepLimits } from './steps/limits.js';
import { stepWebView } from './steps/webview.js';
import { stepWebViewIPC } from './steps/webview-ipc.js';
import { stepWebViewSession } from './steps/webview-session.js';
import { stepAccessibility, stepAccessibilityTalkBack } from './steps/accessibility.js';
import { stepWindow } from './steps/window.js';
import { stepInsetsControl } from './steps/insets-control.js';
import { stepBuild } from './steps/build.js';
import { stepConnectivity } from './steps/connectivity.js';
import { stepClipboard } from './steps/clipboard.js';
import { stepTextLayout } from './steps/text-layout.js';
import { stepViewExtras } from './steps/view-extras.js';
import { stepAccessibilitySettings } from './steps/accessibility-settings.js';
import { stepAccessibilityDelegate, stepAccessibilityDelegateTalkBack } from './steps/accessibility-delegate.js';
import { stepAccessibilityNode } from './steps/accessibility-node.js';
import { stepPermissions } from './steps/permissions.js';
import { stepBitmapPixels } from './steps/bitmap-pixels.js';
import { stepDrawing } from './steps/drawing.js';
import { stepSpannable } from './steps/spannable.js';
import { stepAutofill, stepAutofillAfterClose } from './steps/autofill.js';
import { stepScreenshot } from './steps/screenshot.js';
import { stepReceiveContent } from './steps/receive-content.js';
import { stepWebViewMore } from './steps/webview-more.js';
import { stepBiometric } from './steps/biometric.js';
import { stepMedia } from './steps/media.js';
import { stepLocation } from './steps/location.js';
import { stepNotifications } from './steps/notifications.js';
import { stepAndroidPush } from './steps/android-push.js';
import { stepToast } from './steps/toast.js';
import { stepShare, stepShareAfterClose } from './steps/share.js';
import { stepTakePictureBeforePermissions, stepTakePicture } from './steps/take-picture.js';
import { stepBarcodeBeforeGrant, stepBarcode } from './steps/barcode.js';

/**
 * Context shared by the steps. The activity steps also need the activity (from activitycreate).
 *
 * @typedef {object} StepContext
 * @property {typeof assert} assert Assertion
 * @property {Activity} [activity] The activity
 * @property {Activity} [destroyedActivity] A destroyed activity for InvalidStateError checks
 * @property {Promise<unknown>} [networkDone] The two network steps have finished (the step that
 *   closes and reopens the activity waits for it before taking a heap dump)
 */

/** @type {StepContext} */
const ctx = { assert };

// Whether the top level of main.js has finished: the first activitycreate must come after it
let topLevelFinished = false;

// Wrap each step: if a step throws midway, record one failure and keep running the steps after it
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

// Run the fully synchronous ones first, then the ones with asynchronous parts
run('stepUrl', () => stepUrl(ctx));
run('stepCrypto', () => stepCrypto(ctx));
run('stepEvents', () => stepEvents(ctx));
run('stepErrors', () => stepErrors(ctx));
run('stepWebGlobals', () => stepWebGlobals(ctx));
// The three Intl steps: on iOS they come last because the three comparisons against the web results
// take over ten seconds of the main thread. Only assertions with fixed expected values are left
// here, all synchronous, so they come before the timers step: their native calls are done before
// the timers start measuring time
run('stepIntlNumber', () => stepIntlNumber(ctx));
run('stepIntlPlural', () => stepIntlPlural(ctx));
run('stepIntlDate', () => stepIntlDate(ctx));
run('stepNormalize', () => stepNormalize(ctx));
run('stepTimers', () => stepTimers(ctx));
run('stepPerformance', () => stepPerformance(ctx));
// WebSocket's asynchronous parts each wait on their own (as on iOS, they do not report "done"), at
// most 10 seconds each; the "no new assertion for 5 seconds" before the end marker covers them
run('stepWebSocket', () => stepWebSocket(ctx));

// ===== Activities: wait for activitycreate =====
// When the top level of main.js runs, no activity has been handed to JS yet
run('activities', () => {
  const list = application.activities;
  assert('main.js 顶层执行时 application.activities 是空数组', Array.isArray(list) && list.length === 0, true);
});

// When an activity is created the runtime dispatches synchronously, right after the activity's
// onCreate and before the first frame. The safe area must subscribe at this moment (to catch the
// first dispatch when the window is attached); the App layer's start and resume must also subscribe
// at this moment.
// Only the first activity is taken: the one that is closed and reopened is handled by the last of
// the activity steps
/** @type {Promise<Activity | null>} */
const created = new Promise((resolve) => {
  const timer = setTimeout(() => resolve(null), 5000);
  application.addEventListener('activitycreate', (e) => {
    clearTimeout(timer);
    assert('第一个 activitycreate 在 main.js 的顶层跑完之后才来', topLevelFinished, true);
    const activity = /** @type {ActivityEvent} */ (e).activity;
    run('onActivityCreate', () => onActivityCreate(/** @type {ActivityEvent} */ (e)));
    run('watchSafeArea', () => watchSafeArea(activity));
    run('watchApp', () => watchApp(activity));
    // The first read of application.nativeModules: providers are created here
    run('watchNativeModules', () => watchNativeModules());
    resolve(activity);
  }, { once: true });
});

// The activity steps wait for taps and report "done" themselves; the end marker waits for it
/** @type {Promise<unknown>} */
const sliceDone = (async () => {
  const activity = await created;
  assert('5 秒内收到了 activitycreate', activity !== null, true);
  if (activity === null) return;
  ctx.activity = activity;
  await runAsync('stepSlice', () => stepSlice(ctx));
  await runAsync('stepInheritance', () => stepInheritance(ctx));
  await runAsync('stepSafeArea', () => stepSafeArea(ctx));
  // The tree step changes the phone's display density (restored when the script exits), so it comes
  // last among the activity steps
  await runAsync('stepTree', () => stepTree(ctx));
  // Press back to close the activity and open it again; after that ctx.activity is the new activity
  await runAsync('stepActivityLifecycle', () => stepActivityLifecycle(ctx));
  await runAsync('stepLayout', () => stepLayout(ctx));
  await runAsync('stepAppearance', () => stepAppearance(ctx));
  await runAsync('stepText', () => stepText(ctx));
  await runAsync('stepTouch', () => stepTouch(ctx));
  // The text field brings up the keyboard: this step dismisses it and clears the activity's content
  // itself
  await runAsync('stepInput', () => stepInput(ctx));
  // Per-frame insets while the keyboard shows and hides: also uses a text field to bring up the
  // keyboard, then dismisses it and clears the activity's content itself
  await runAsync('stepInsetsAnimation', () => stepInsetsAnimation(ctx));
  await runAsync('stepImage', () => stepImage(ctx));
  // The scrolling and animation steps both change phone settings (display density, animation
  // duration scale), restored when the script exits
  await runAsync('stepScroll', () => stepScroll(ctx));
  // The list also changes the display density once, restored when the script exits
  await runAsync('stepList', () => stepList(ctx));
  await runAsync('stepListSpanSnap', () => stepListSpanSnap(ctx));
  await runAsync('stepListTouch', () => stepListTouch(ctx));
  await runAsync('stepListDecor', () => stepListDecor(ctx));
  await runAsync('stepListAnimator', () => stepListAnimator(ctx));
  await runAsync('stepAnimation', () => stepAnimation(ctx));
  // Web pages: can only load once attached to the activity; at the end clear the activity's content
  await runAsync('stepWebView', () => stepWebView(ctx));
  await runAsync('stepWebViewIPC', () => stepWebViewIPC(ctx));
  await runAsync('stepWebViewSession', () => stepWebViewSession(ctx));
  // More on web pages: finding text, loadURL's options, history, the User-Agent
  await runAsync('stepWebViewMore', () => stepWebViewMore(ctx));
  await runAsync('stepAccessibility', () => stepAccessibility(ctx));
  // More on TextView and EditText: line breaking, languages, metrics, cursor and handles
  await runAsync('stepTextLayout', () => stepTextLayout(ctx));
  // More on View, ImageView, Drawable and Typeface: direction, clipping, sound effects, color filter;
  // taps one view and looks at screen pixels
  await runAsync('stepViewExtras', () => stepViewExtras(ctx));
  // Accessibility, second part: role, checked, actions and the action event; dumps the screen
  // reader tree through the test server
  await runAsync('stepAccessibilityDelegate', () => stepAccessibilityDelegate(ctx));
  // Accessibility, third part: roleDescription, rangeInfo, isSelected, expanded, collection info,
  // removing built-in actions and argument actions
  await runAsync('stepAccessibilityNode', () => stepAccessibilityNode(ctx));
  // The window: turns the screen to landscape and back, goes into split screen and out (the runner
  // leaves split screen when the script exits), moves the App to the back, and closes the activity
  // twice, opening it again each time: after that ctx.activity is the new activity
  await runAsync('stepWindow', () => stepWindow(ctx));
  await runAsync('stepInsetsControl', () => stepInsetsControl(ctx));
})();

// The two network steps do not touch the UI and run in parallel with the chain above; between
// themselves they run one after the other: fetch-stream has assertions that measure timing and
// backpressure, and the fetch step has assertions that measure concurrent timing, so neither lets
// the other's traffic mix in while it runs (on iOS these two steps never run at the same time
// either). The half that uses the local test server needs the runner to start the server and set up
// adb reverse first
/** @type {Promise<unknown>} */
const networkDone = (async () => {
  await runAsync('stepFetch', () => stepFetch(ctx));
  await runAsync('stepFetchStream', () => stepFetchStream(ctx));
  await runAsync('stepBlobSlice', () => stepBlobSlice(ctx));
})();
ctx.networkDone = networkDone;

// After everything has run, print one end-marker line; the runner outside waits for it. As on iOS:
// no new assertion for 5 consecutive seconds counts as finished, checked once a second
let seen = assertStats().asserts;
let calm = 0;
const tick = () => {
  const now = assertStats().asserts;
  calm = now === seen ? calm + 1 : 0;
  seen = now;
  if (calm < 5) { setTimeout(tick, 1000); return; }
  console.log('[acceptance] done ' + JSON.stringify(assertStats()));
};
// The App layer leaves the App (opens a browser) and at the end also closes the activity and opens
// a new one with a URL, so it runs after the tap and network steps have finished.
// The global error outlet step deliberately throws a few uncaught exceptions, so it comes last and
// does not mix with other steps
Promise.allSettled([sliceDone, networkDone]).then(async () => {
  // Storage and files do not touch the UI; they run here, not alongside other steps (the files step
  // writes 1 MB, which must not end up in the Java heap dumped earlier)
  await runAsync('stepStorage', () => stepStorage(ctx));
  await runAsync('stepKeyStore', () => stepKeyStore(ctx));
  await runAsync('stepFileSystem', () => stepFileSystem(ctx));
  // crypto.subtle: no UI. One part checks that a long derivation leaves the main thread free, so it
  // runs here, where no other step is busy on the main thread
  await runAsync('stepCryptoSubtle', () => stepCryptoSubtle(ctx));
  await runAsync('stepCryptoSubtleDocs', () => stepCryptoSubtleDocs(ctx));
  await runAsync('stepCryptoSubtleAsymmetric', () => stepCryptoSubtleAsymmetric(ctx));
  await runAsync('stepCryptoSubtleOkp', () => stepCryptoSubtleOkp(ctx));
  // Bitmap: encoding, reading and writing pixels. At the end it shows a bitmap and reads screen pixels
  // through the test server
  await runAsync('stepBitmapPixels', () => stepBitmapPixels(ctx));
  await runAsync('stepDrawing', () => stepDrawing(ctx));
  await runAsync('stepSpannable', () => stepSpannable(ctx));
  // Native modules: no UI. The example module is in @nacrejs/example-module
  await runAsync('stepNativeModules', () => stepNativeModules(ctx));
  await runAsync('stepAndroidPush', () => stepAndroidPush(ctx));
  // Device information: no UI; compares with the phone's system properties through the test server
  await runAsync('stepBuild', () => stepBuild(ctx));
  // Network connectivity: ConnectivityManager + NetworkCapabilities
  await runAsync('stepConnectivity', () => stepConnectivity(ctx));
  // The clipboard: reading it needs the App to have focus, so it runs while the activity is in the
  // foreground; puts back what was on the clipboard at the end
  await runAsync('stepClipboard', () => stepClipboard(ctx));
  // Receiving rich content: needs the activity in the foreground (the runner presses the paste key);
  // puts back what was on the clipboard at the end
  await runAsync('stepReceiveContent', () => stepReceiveContent(ctx));
  // Screenshot detection: the runner takes two system screenshots (deleted when the script exits)
  await runAsync('stepScreenshot', () => stepScreenshot(ctx));
  // Toast: shows a dozen toasts (the App must be in the foreground) and reads the system's toast
  // queue through the test server
  await runAsync('stepToast', () => stepToast(ctx));
  // The user's accessibility settings: switches high contrast text and audio description for real
  // (restored when the script exits)
  await runAsync('stepAccessibilitySettings', () => stepAccessibilitySettings(ctx));
  // Biometrics, picking and saving photos, location, notifications: system dialogs, the photo
  // picker, a test location provider and the notification shade, driven by the runner. Tapping a
  // notification brings the App back to the front. The picker and the tap pause and resume the
  // activity, so they run before the permissions step replaces it: the App layer checks that the
  // activity it opens has only been started and resumed
  await runAsync('stepBiometric', () => stepBiometric(ctx));
  await runAsync('stepMedia', () => stepMedia(ctx));
  await runAsync('stepTakePictureBeforePermissions', () => stepTakePictureBeforePermissions(ctx));
  await runAsync('stepShare', () => stepShare(ctx));
  await runAsync('stepLocation', () => stepLocation(ctx));
  await runAsync('stepNotifications', () => stepNotifications(ctx));
  await runAsync('stepBarcodeBeforeGrant', () => stepBarcodeBeforeGrant(ctx));
  // Runtime permissions: the runner taps the system's dialog; closes the activity once and opens it
  // again, after that ctx.activity is the new activity
  // Autofill: the first part keeps the activity's AutofillManager, the second checks it after the
  // permissions step closed that activity
  await runAsync('stepAutofill', () => stepAutofill(ctx));
  await runAsync('stepPermissions', () => stepPermissions(ctx));
  await runAsync('stepAutofillAfterClose', () => stepAutofillAfterClose(ctx));
  await runAsync('stepShareAfterClose', () => stepShareAfterClose(ctx));
  await runAsync('stepBarcode', () => stepBarcode(ctx));
  // Events the runtime dispatches itself don't go through an overridden dispatchEvent: sets the
  // activity's content and clears it again at the end
  await runAsync('stepRuntimeDispatch', () => stepRuntimeDispatch(ctx));
  // The memory limit: takes several hundred MB, so it runs after the steps that do not touch the UI
  await runAsync('stepLimits', () => stepLimits(ctx));
  await runAsync('stepApp', () => stepApp(ctx));
  await runAsync('stepErrorEvents', () => stepErrorEvents(ctx));
  await runAsync('stepRejectionHandled', () => stepRejectionHandled(ctx));
  // Launches the system camera twice (pausing and resuming the activity), so it runs after stepApp
  // finishes checking the reopened activity's lifecycle and before TalkBack turns on
  await runAsync('stepTakePicture', () => stepTakePicture(ctx));
  // Really turns TalkBack on and off twice (this changes the phone's settings, restored when the
  // script exits). Every time TalkBack is turned on it shows a tutorial screen and pushes the App
  // to the background, so this comes after every step that watches the activity lifecycle, at the
  // very end
  await runAsync('stepAccessibilityTalkBack', () => stepAccessibilityTalkBack(ctx));
  // The screen reader's focus: turns TalkBack on once more and moves the focus right away
  await runAsync('stepAccessibilityDelegateTalkBack', () => stepAccessibilityDelegateTalkBack(ctx));
}).then(() => { setTimeout(tick, 1000); });

topLevelFinished = true;
