/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/keychain" />
/// <reference types="@nacrejs/app-tracking-transparency" />
/// <reference types="@nacrejs/local-authentication" />
/// <reference types="@nacrejs/camera" />
/// <reference types="@nacrejs/photos" />
/// <reference types="@nacrejs/contacts" />
/// <reference types="@nacrejs/core-location" />
/// <reference types="@nacrejs/user-notifications" />
/// <reference types="@nacrejs/push" />
/// <reference types="@nacrejs/av-capture" />
//
// The entry point of this App. It is both Nacre's **first client** and its **acceptance tests**:
// every capability that is added gets a section under steps/, and a run on the simulator shows
// whether all the assertions pass.
//
// Two kinds of step:
//   - The top-level ones run at the top level of the script, so they are imported for their side
//     effects, in the order below
//   - The ones in the scene callback are functions that take a ctx (scene / assert / vc)
//
// Bundle: npm run build  ->  dist/main.js (iife, classic script), the "entry" in nacre.config.json
// Types: npm run check

// -- Top level: runs in this order --
import './steps/console-basics.js';
import './steps/application.js';
import './steps/error-outlet.js';
import './steps/extras.js';
import './steps/lifecycle.js';
import './steps/wrapper-scene.js';

import { assert, assertStats } from './support.js';
import { stepSubclass, stepSubclassLive } from './steps/subclass.js';
import { stepStorage } from './steps/storage.js';
import { stepFileSystem } from './steps/filesystem.js';
import { stepBundle } from './steps/bundle.js';
import { stepKeychain } from './steps/keychain.js';
import { stepColor } from './steps/color.js';
import { stepTextField } from './steps/textfield.js';
import { stepWindow } from './steps/window.js';
import { stepImage } from './steps/image.js';
import { stepUrl } from './steps/url.js';
import { stepFetch } from './steps/fetch.js';
import { stepWebSocket } from './steps/websocket.js';
import { stepTimers } from './steps/timers.js';
import { stepPerformance } from './steps/performance.js';
import { stepIntlNumber } from './steps/intl-number.js';
import { stepIntlPlural } from './steps/intl-plural.js';
import { comparisonsDone } from './steps/intl-compare.js';
import { stepIntlDate } from './steps/intl-date.js';
import { stepNormalize } from './steps/normalize.js';
import { stepCrypto } from './steps/crypto.js';
import { stepCryptoSubtle } from './steps/crypto-subtle.js';
import { stepCryptoSubtleDocs } from './steps/crypto-subtle-docs.js';
import { stepCryptoSubtleAsymmetric } from './steps/crypto-subtle-asymmetric.js';
import { stepCryptoSubtleOkp } from './steps/crypto-subtle-okp.js';
import { stepDevice } from './steps/device.js';
import { stepConversion } from './steps/conversion.js';
import { stepPasteboard } from './steps/pasteboard.js';
import { stepFeedback } from './steps/feedback.js';
import { stepAutolayout } from './steps/autolayout.js';  // includes CALayer
import { stepControl } from './steps/control.js';
import { stepButton } from './steps/button.js';
import { stepHelloWorld } from './steps/hello-world.js';
import { stepScroll } from './steps/scroll.js';
import { stepStack } from './steps/stack.js';
import { stepTransform } from './steps/transform.js';
import { stepGradient } from './steps/gradient.js';
import { stepShapes } from './steps/shapes.js';
import { stepAnimation } from './steps/animation.js';
import { stepKeyframe } from './steps/keyframe.js';
import { stepAnimatedImage } from './steps/animated-image.js';
import { stepDisplayLink } from './steps/displaylink.js';
import { stepGesture } from './steps/gesture.js';
import { stepNavigation } from './steps/navigation.js';
import { stepModal } from './steps/modal.js';
import { stepOwnership } from './steps/ownership.js';
import { stepLifetime } from './steps/lifetime.js';
import { stepContainers } from './steps/containers.js';
import { stepTraits } from './steps/traits.js';
import { stepWebView } from './steps/webview.js';
import { stepWebAdditions } from './steps/web-additions.js';
import { stepValueControls } from './steps/value-controls.js';
import { stepIndicators } from './steps/indicators.js';
import { stepSystemControls } from './steps/system-controls.js';
import { stepViewAdditions } from './steps/view-additions.js';
import { stepViewBehaviors } from './steps/view-behaviors.js';
import { stepLabelAndText } from './steps/label-and-text.js';
import { stepScrollAndControls } from './steps/scroll-and-controls.js';
import { stepViewLayerNavControls } from './steps/view-layer-nav-controls.js';
import { stepWindowSliderParagraphAnimator } from './steps/window-slider-paragraph-animator.js';
import { stepRemainingUiApis } from './steps/remaining-ui-apis.js';
import { stepRemainingFoundationApis } from './steps/remaining-foundation-apis.js';
import { stepNavigationAdditions } from './steps/navigation-additions.js';
import { stepLocale } from './steps/locale.js';
import { stepScreen } from './steps/screen.js';
import { stepKeyboard } from './steps/keyboard.js';
import { stepPageOverrides } from './steps/page-overrides.js';
import { stepMemoryPressure } from './steps/memory-pressure.js';
import { stepLayerTransform } from './steps/layer-transform.js';
import { stepMarkedText } from './steps/marked-text.js';
import { stepDragTarget } from './steps/drag-target.js';
import { stepGestureDelegate } from './steps/gesture-delegate.js';
import { stepNetwork } from './steps/network.js';
import { stepPush } from './steps/push.js';
import { stepAvCapture } from './steps/av-capture.js';
import { stepBarcodeDetector } from './steps/barcode-detector.js';
import { stepUpperLayer } from './steps/upper-layer.js';
import { stepAccessibility } from './steps/accessibility.js';
import { stepShadowPath } from './steps/shadow-path.js';
import { stepBackgroundTask } from './steps/background-task.js';
import { stepTextViewShould } from './steps/text-view-should.js';
import { stepGestures } from './steps/gestures.js';
import { stepAlerts } from './steps/alerts.js';
import { stepPopover } from './steps/popover.js';
import { stepEffects } from './steps/effects.js';
import { stepTextView } from './steps/text-view.js';
import { stepBars } from './steps/bars.js';
import { stepInputEditing } from './steps/input-editing.js';
import { stepSyncCallbacks } from './steps/sync-callbacks.js';
import { stepCollection } from './steps/collection.js';
import { stepAttributedString } from './steps/attributed-string.js';
import { stepAppearance } from './steps/appearance.js';
import { stepAppTrackingTransparency } from './steps/app-tracking-transparency.js';
import { stepLocalAuthentication } from './steps/local-authentication.js';
import { stepCamera } from './steps/camera.js';
import { stepPhotos } from './steps/photos.js';
import { stepContacts } from './steps/contacts.js';
import { stepCoreLocation } from './steps/core-location.js';
import { stepUserNotifications } from './steps/user-notifications.js';
import { stepSemantics } from './steps/semantics.js';
import { stepEnumProperties } from './steps/enum-properties.js';
import { stepArgValues } from './steps/arg-values.js';
import { stepWebGlobals } from './steps/web-globals.js';
import { stepErrors } from './steps/errors.js';
import { stepEvents } from './steps/events.js';
import { stepOpenURL } from './steps/openurl.js';
import { stepFetchStream } from './steps/fetch-stream.js';
import { stepNativeModules } from './steps/native-modules.js';
import { stepUname } from './steps/uname.js';
import { stepScrollZoom } from './steps/scroll-zoom.js';
import { stepPasteboardItems } from './steps/pasteboard-items.js';
import { stepRuntimeDispatch } from './steps/runtime-dispatch.js';
import { stepPropertyAnimator } from './steps/property-animator.js';
import { stepBlobSlice } from './steps/blob-slice.js';
import { stepRejectionHandled } from './steps/rejection-handled.js';
import { stepWebNewWindow } from './steps/web-new-window.js';
import { stepLayoutEvents } from './steps/layout-events.js';
import { stepNavPopGesture } from './steps/nav-pop-gesture.js';
import { stepSheet } from './steps/sheet.js';

/**
 * The context shared by the steps. Only these few things are shared across sections; everything
 * else is local to a section.
 *
 * @typedef {object} StepContext
 * @property {UIWindowScene} scene The scene connected this time
 * @property {typeof assert} assert Assertions
 * @property {UIViewController} vc The root page, written back by stepWindow once created
 * @property {UIWindow} win The window, likewise. The timers section listens for becomekey on it
 * @property {UINavigationController} [nav] The navigation controller; the GC step uses it to check
 *   the ownership edges of the stack
 * @property {UIViewController} [modalPage] The card that can be dragged away, created by stepModal
 * @property {UIStackView} [systemPanel] The panel in the system capabilities section; steps add a
 *   row of buttons to it
 * @property {import("./waterfall.js").Waterfall["section"]} section Starts a new section and
 *   returns its content area
 * @property {UIStackView} column The vertical stack holding all the sections, created by stepWindow
 * @property {Promise<void>} [webViewDone] Fulfilled when all the asynchronous assertions of the web
 *   view step have run
 * @property {Promise<void>} [quiet] Fulfilled when the earlier long-waiting checks have all run;
 *   provided by the last such step
 * @property {import("./waterfall.js").Waterfall["dock"]} dock Attaches the bottom edge of the
 *   waterfall to the top of a view
 */

// How many times sceneconnect has arrived. This App has only one scene, so it should arrive only
// once.
// On iOS 26 it arrived twice: the acceptance tests focus a text field automatically on launch, and
// when the keyboard came up the system connected an internal scene that holds the keyboard window;
// the runtime passed that one on too, so the whole suite ran twice and the two runs trampled each
// other's storage
let sceneConnects = 0;

// Which steps to run only. Normally there is no value and everything runs. When the runner is given
// --steps, the bundler replaces the expression globalThis.__NACRE_STEPS__ with a string (esbuild's
// --define), so the filter is written into the build, not read at run time: the App has no
// interface for reading launch arguments.
// The step that creates the window always runs: the other steps need the page and sections it
// creates
/** @type {string | undefined} */
const stepFilterText = /** @type {any} */ (globalThis).__NACRE_STEPS__;
const stepFilter = typeof stepFilterText === 'string' && stepFilterText !== ''
  ? stepFilterText.split(',') : null;
if (stepFilter !== null) console.log('只跑这几步：' + stepFilter.join('、') + '（外加建窗口那一步）');
// Steps that depend on other steps. Each step has been run on its own (fifty-seven of them), and
// only these two depend on others: one assertion of the modal step assumes the page is in a
// navigation controller, and the ownership step uses the navigation controller left by the
// navigation step (without it, it reports itself as unverified). Choosing the one on the left also
// runs the ones on the right
/** @type {Record<string, string[]>} */
const STEP_NEEDS = {
  stepModal: ['stepNavigation'],
  stepOwnership: ['stepNavigation'],
};
const stepNeeded = stepFilter === null ? [] : stepFilter.flatMap((name) => STEP_NEEDS[name] ?? []);
if (stepNeeded.length > 0) console.log('它们依赖的也跑：' + [...new Set(stepNeeded)].join('、'));
/** @param {string} name */
const stepWanted = (name) => stepFilter === null || name === 'stepWindow' ||
                             stepFilter.includes(name) || stepNeeded.includes(name);

application.addEventListener('sceneconnect', (e) => {
  sceneConnects++;
  if (sceneConnects === 1) {
    // Must not throw if the class does not exist yet: this listener is in charge of starting the
    // steps
    const isSceneEvent = typeof SceneEvent === 'function' && e instanceof SceneEvent;
    setTimeout(() => {
      assert('sceneconnect 是 SceneEvent', isSceneEvent, true);
      assert('sceneconnect 只来了一次（键盘的内部场景不算数）', sceneConnects, 1);
      assert('application.scenes 里也只有一个', application.scenes.length, 1);
    }, 6000);
  }
  // vc only exists after stepWindow creates it, so this is a cast
  const ctx = /** @type {StepContext} */ ({ scene: e.scene, assert });

  // Every step is wrapped: if a step throws halfway, one failure is recorded and the following
  // steps run as usual.
  // Without the wrapper, a step that throws (the alerts step once did) stops every step after it
  // from running (the blur, ownership and three Intl comparisons), while the failure count grows by
  // only one: assertions that did not run are invisible
  /** @type {string[]} */
  const stepNames = [];   // every registered step, run or not: used to catch misspelled names in --steps
  let early = true;       // still in the earliest batch of steps (the ones that finish synchronously)
  let earlySteps = 0;     // how many steps of the earliest batch actually ran (not counting the window)
  /** @template T @param {string} name @param {() => T} fn @returns {T | undefined} */
  const run = (name, fn) => {
    stepNames.push(name);
    if (!stepWanted(name)) return undefined;
    if (early && name !== 'stepWindow') earlySteps++;
    try {
      return fn();
    } catch (err) {
      console.log('  ✗ 步骤 ' + name + ' 中途抛了，它后面的断言没跑: ' +
                  (err instanceof Error ? err.message : String(err)));
      return undefined;
    }
  };

  // Order matters: stepWindow creates the window and root page, and the later steps attach things
  // to it
  run('stepSubclass', () => stepSubclass());
  run('stepStorage', () => stepStorage());
  run('stepFileSystem', () => stepFileSystem());
  run('stepBundle', () => stepBundle());
  run('stepKeychain', () => stepKeychain());
  run('stepColor', () => stepColor(ctx));
  run('stepWindow', () => stepWindow(ctx));
  run('stepImage', () => stepImage(ctx));
  run('stepUrl', () => stepUrl(ctx));
  run('stepFetch', () => stepFetch(ctx));
  run('stepWebSocket', () => stepWebSocket(ctx));
  run('stepTimers', () => stepTimers(ctx));
  run('stepPerformance', () => stepPerformance(ctx));
  run('stepCrypto', () => stepCrypto(ctx));
  run('stepDevice', () => stepDevice(ctx));
  run('stepConversion', () => stepConversion(ctx));
  run('stepAutolayout', () => stepAutolayout(ctx));
  run('stepControl', () => stepControl(ctx));
  run('stepButton', () => stepButton(ctx));
  run('stepScroll', () => stepScroll(ctx));
  run('stepStack', () => stepStack(ctx));
  run('stepTextField', () => stepTextField(ctx));   // uses ctx.vc, so it must come after stepWindow
  run('stepTransform', () => stepTransform(ctx));
  run('stepGradient', () => stepGradient(ctx));
  run('stepShapes', () => stepShapes(ctx));
  run('stepAnimation', () => stepAnimation(ctx));
  run('stepKeyframe', () => stepKeyframe(ctx));
  run('stepAnimatedImage', () => stepAnimatedImage(ctx));
  run('stepDisplayLink', () => stepDisplayLink(ctx));
  run('stepGesture', () => stepGesture(ctx));
  run('stepPasteboard', () => stepPasteboard(ctx));
  run('stepFeedback', () => stepFeedback(ctx));
  run('stepNavigation', () => stepNavigation(ctx));
  run('stepModal', () => stepModal(ctx));
  run('stepContainers', () => stepContainers(ctx));
  run('stepTraits', () => stepTraits(ctx));
  ctx.webViewDone = run('stepWebView', () => stepWebView(ctx));

  // The steps above are the earliest ones and finish synchronously in this callback. The ones below
  // do not run synchronously here: they are queued, **one task per step**, so the UI gets a layout
  // pass and other timers get to run between steps.
  //
  // The reason was measured: with every step running synchronously in this one callback, the
  // synchronous part reached 8 seconds (2.1 seconds for the alerts step alone), while the earlier
  // steps' deadlines such as "wait for the UI to be on screen" or "wait for the first frame" are 6
  // to 8 seconds; the deadlines ran out before the callback returned and before the UI had been
  // laid out even once, and existing assertions passed only some of the time. Queued this way, the
  // duration of the part above does not grow with the classes that are added.
  //
  // When binding a group of classes, add a line to this array. The order is the execution order
  //
  // When a step has an asynchronous part and uses something only one can hold at a time (presenting
  // a modal page, focus), it returns "all done" as a Promise, and the next step waits for it to
  // fulfill before starting. The alerts step does this: it really presents an alert and dismisses
  // it; without waiting for it, the lifecycle step after it would present its own page and the two
  // would compete for the same slot, which was seen in practice
  /** @type {[string, () => unknown][]} */
  const later = [
    ['stepValueControls', () => stepValueControls(ctx)],
    ['stepHelloWorld', () => stepHelloWorld(ctx)],
    ['stepIndicators', () => stepIndicators(ctx)],
    ['stepSystemControls', () => stepSystemControls(ctx)],
    ['stepViewAdditions', () => stepViewAdditions(ctx)],
    ['stepViewBehaviors', () => stepViewBehaviors(ctx)],
    ['stepNavigationAdditions', () => stepNavigationAdditions(ctx)],
    ['stepLocale', () => stepLocale(ctx)],
    ['stepScreen', () => stepScreen(ctx)],
    ['stepGestures', () => stepGestures(ctx)],
    ['stepAlerts', () => stepAlerts(ctx)],
    ['stepPopover', () => stepPopover(ctx)],
    ['stepEffects', () => stepEffects(ctx)],
    ['stepTextView', () => stepTextView(ctx)],
    ['stepBars', () => stepBars(ctx)],
    ['stepInputEditing', () => stepInputEditing(ctx)],
    ['stepSyncCallbacks', () => stepSyncCallbacks(ctx)],
    ['stepCollection', () => stepCollection(ctx)],
    ['stepAttributedString', () => stepAttributedString(ctx)],
    // This step presents a full-screen modal page that covers the whole screen. The web view step's
    // asynchronous assertions may not have finished yet, and a covered web page stops updating, so
    // wait for them
    ['stepAppearance', () => Promise.resolve(ctx.webViewDone).then(() => stepAppearance(ctx))],
    ['stepAppTrackingTransparency', () => stepAppTrackingTransparency(ctx)],
    ['stepLocalAuthentication', () => stepLocalAuthentication(ctx)],
    ['stepCamera', () => stepCamera(ctx)],
    ['stepPhotos', () => stepPhotos(ctx)],
    ['stepContacts', () => stepContacts(ctx)],
    ['stepCoreLocation', () => stepCoreLocation(ctx)],
    ['stepUserNotifications', () => stepUserNotifications(ctx)],
    ['stepSemantics', () => stepSemantics(ctx)],
    ['stepEnumProperties', () => stepEnumProperties(ctx)],
    ['stepArgValues', () => stepArgValues(ctx)],
    ['stepWebGlobals', () => stepWebGlobals(ctx)],
    ['stepErrors', () => stepErrors(ctx)],
    ['stepEvents', () => stepEvents(ctx)],
    ['stepOpenURL', () => stepOpenURL(ctx)],
    ['stepFetchStream', () => stepFetchStream(ctx)],
    ['stepNativeModules', () => stepNativeModules(ctx)],
    ['stepWebAdditions', () => stepWebAdditions(ctx)],
    ['stepKeyboard', () => stepKeyboard(ctx)],
    ['stepPageOverrides', () => stepPageOverrides(ctx)],
    ['stepMemoryPressure', () => stepMemoryPressure(ctx)],
    ['stepLayerTransform', () => stepLayerTransform(ctx)],
    // These three steps present their own full-screen pages and cover the web view; a covered web
    // page stops updating, so, like the "appear and disappear" step, they wait for the web view
    // step's asynchronous assertions to finish before starting
    ['stepMarkedText', () => Promise.resolve(ctx.webViewDone).then(() => stepMarkedText(ctx))],
    ['stepDragTarget', () => Promise.resolve(ctx.webViewDone).then(() => stepDragTarget(ctx))],
    ['stepGestureDelegate', () => Promise.resolve(ctx.webViewDone).then(() => stepGestureDelegate(ctx))],
    ['stepNetwork', () => stepNetwork(ctx)],
    ['stepPush', () => stepPush(ctx)],
    ['stepAvCapture', () => stepAvCapture(ctx)],
    ['stepBarcodeDetector', () => stepBarcodeDetector(ctx)],
    ['stepUpperLayer', () => stepUpperLayer(ctx)],
    ['stepSubclassLive', () => stepSubclassLive(ctx)],
    ['stepAccessibility', () => stepAccessibility(ctx)],
    ['stepShadowPath', () => stepShadowPath(ctx)],
    ['stepBackgroundTask', () => stepBackgroundTask(ctx)],
    // Presents its own full-screen page; like the three steps above, it waits for the web view step
    // to finish
    ['stepTextViewShould', () => Promise.resolve(ctx.webViewDone).then(() => stepTextViewShould(ctx))],
    ['stepLabelAndText', () => Promise.resolve(ctx.webViewDone).then(() => stepLabelAndText(ctx))],
    ['stepScrollAndControls', () => Promise.resolve(ctx.webViewDone).then(() => stepScrollAndControls(ctx))],
    ['stepViewLayerNavControls', () => Promise.resolve(ctx.webViewDone).then(() => stepViewLayerNavControls(ctx))],
    ['stepWindowSliderParagraphAnimator', () => Promise.resolve(ctx.webViewDone).then(() => stepWindowSliderParagraphAnimator(ctx))],
    ['stepRemainingUiApis', () => Promise.resolve(ctx.webViewDone).then(() => stepRemainingUiApis(ctx))],
    ['stepRemainingFoundationApis', () => stepRemainingFoundationApis(ctx)],
    ['stepUname', () => stepUname(ctx)],
    ['stepScrollZoom', () => Promise.resolve(ctx.webViewDone).then(() => stepScrollZoom(ctx))],
    ['stepCryptoSubtle', () => stepCryptoSubtle(ctx)],
    ['stepCryptoSubtleDocs', () => stepCryptoSubtleDocs(ctx)],
    ['stepCryptoSubtleAsymmetric', () => stepCryptoSubtleAsymmetric(ctx)],
    ['stepCryptoSubtleOkp', () => stepCryptoSubtleOkp(ctx)],
    ['stepPasteboardItems', () => stepPasteboardItems(ctx)],
    ['stepRuntimeDispatch', () => stepRuntimeDispatch()],
    ['stepPropertyAnimator', () => stepPropertyAnimator(ctx)],
    ['stepBlobSlice', () => stepBlobSlice(ctx)],
    ['stepRejectionHandled', () => stepRejectionHandled(ctx)],
    ['stepWebNewWindow', () => Promise.resolve(ctx.webViewDone).then(() => stepWebNewWindow(ctx))],
    ['stepLayoutEvents', () => Promise.resolve(ctx.webViewDone).then(() => stepLayoutEvents(ctx))],
    ['stepNavPopGesture', () => Promise.resolve(ctx.webViewDone).then(() => stepNavPopGesture(ctx))],
    ['stepSheet', () => Promise.resolve(ctx.webViewDone).then(() => stepSheet(ctx))],
  ];
  // The finishing steps come last, in their established order. The final three comparisons with the
  // web view have tens of thousands of entries each and take more than ten seconds on the main
  // thread: they start only after the lifecycle step's GC check has ended and the main thread is
  // idle (see intl-compare.js), so they do not crowd out the earlier timing-sensitive assertions
  later.push(
    ['stepOwnership', () => stepOwnership(ctx)],
    ['stepLifetime', () => { ctx.quiet = stepLifetime(ctx); }],
    ['stepIntlNumber', () => stepIntlNumber(ctx)],
    ['stepIntlPlural', () => stepIntlPlural(ctx)],
    ['stepIntlDate', () => stepIntlDate(ctx)],
    ['stepNormalize', () => stepNormalize(ctx)],
  );
  // After everything has run, print a done marker line. The runner outside (scripts/verify.mjs)
  // waits for exactly this: only once it arrives are the results counted, and if it does not arrive
  // in time the run fails.
  //
  // "Everything has run" has two levels. The queued steps, the web view step, the ownership groups
  // and the three comparisons all hand over "done", and these are waited for. The asynchronous
  // parts of the earliest steps do not (thirty-odd steps, each waiting on its own), so one more
  // condition is added: 5 seconds in a row with no new assertion. Their deadlines are at most 10
  // seconds, and the queued steps take several minutes, so those deadlines are long past by then
  const finish = () => {
    let seen = assertStats().asserts;
    let calm = 0;
    const tick = () => {
      const now = assertStats().asserts;
      calm = now === seen ? calm + 1 : 0;
      seen = now;
      if (calm < 5) { setTimeout(tick, 1000); return; }
      console.log('[acceptance] done ' + JSON.stringify(
        stepFilter === null ? assertStats() : { ...assertStats(), steps: stepFilter }));
    };
    Promise.allSettled([ctx.webViewDone, ctx.quiet, comparisonsDone()])
      .then(() => { setTimeout(tick, 1000); });
  };
  early = false;
  // A name in --steps that is not a step: record a failure. The runner also checks first; this is
  // the backstop
  if (stepFilter !== null) {
    const all = [...stepNames, ...later.map(([name]) => name)];
    for (const name of stepFilter) {
      if (!all.includes(name)) console.log('  ✗ 没有这个步骤：' + name);
    }
  }
  /** @type {Promise<unknown> | null} */
  let activePending = null;
  const runLater = (/** @type {number} */ index) => {
    if (index >= later.length) { finish(); return; }
    const pending = /** @type {any} */ (run(later[index][0], later[index][1]));
    const next = () => {
      activePending = null;
      setTimeout(() => runLater(index + 1), 0);
    };
    if (pending !== undefined && pending !== null && typeof pending.then === 'function') {
      // Hold the active step promise from the outer closure so V8 cannot collect a suspended
      // async frame during GC while it awaits an unrooted target.
      activePending = pending;
      // An async step that throws halfway rejects its Promise: record a failure, like a synchronous
      // step. With then(next, next) the rejection would be swallowed, and the assertions after that
      // point in the step not running would go unnoticed
      pending.then(next, (/** @type {unknown} */ err) => {
        console.log('  ✗ 步骤 ' + later[index][0] + ' 中途抛了，它后面的断言没跑: ' +
                    (err instanceof Error ? err.message : String(err)));
        next();
      });
    } else {
      next();
    }
  };
  // Wait for the earliest steps' own asynchronous parts to finish before starting. Some of them
  // wait for focus or for the first frame, some need the main thread to be idle during that time
  // (the file system check that "timers keep running during a write"); the later steps start with
  // synchronous work and take focus, which would break those assertions, as seen in practice.
  // The deadlines of those steps are at most 10 seconds; by then they have either got what they
  // waited for or reported themselves as unverified
  const EARLY_STEPS_SETTLE_MS = 10000;
  // No need to wait when none of the earliest batch ran (only queued steps were chosen)
  setTimeout(() => runLater(0), earlySteps > 0 ? EARLY_STEPS_SETTLE_MS : 0);

  console.log('✓ 屏幕上：一个纵向滚动的瀑布，每一步一个区块，带小标题；输入框那张卡片贴在底部');
});

application.addEventListener('scenedisconnect', (e) => {
  console.log('✓ 收到 scenedisconnect, scene =', e.scene instanceof UIWindowScene);
});

console.log('--- 以下故意抛出未捕获异常，main.js 会被标记为 failed，这是预期的 ---');
throw new Error('故意抛的未捕获异常');
