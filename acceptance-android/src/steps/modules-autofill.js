// Acceptance step for application.nativeModules (@nacrejs/example-module) and Autofill.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/** @param {() => Promise<unknown>} fn */
async function thrownAsync(fn) {
  try {
    await fn();
    return null;
  } catch (err) {
    return err;
  }
}

/** @type {unknown} */
let firstCreateCurrentActivity = null;

export function watchNativeModules() {
  const example = application.nativeModules.get('example');
  firstCreateCurrentActivity = example.call('currentActivity');
}

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepModulesAutofill(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // ---------- 1. NativeModules ----------
  const modules = application.nativeModules;
  assert('modules: application.nativeModules instanceof NativeModules', modules instanceof NativeModules, true);
  assert('modules: application.nativeModules singleton stable', application.nativeModules === modules, true);
  assert('modules: new NativeModules() throws TypeError', thrown(() => new /** @type {any} */ (NativeModules)()) instanceof TypeError, true);
  assert('modules: new NativeModule() throws TypeError', thrown(() => new /** @type {any} */ (NativeModule)()) instanceof TypeError, true);

  assert('modules: first activitycreate currentActivity is MainActivity',
    firstCreateCurrentActivity, 'nacre.app.MainActivity');

  const names = modules.names;
  assert('modules: names includes example and exampleObject',
    names.includes('example') && names.includes('exampleObject') && Object.isFrozen(names),
    true);
  assert('modules: exampleObject sync call hello',
    modules.get('exampleObject').call('hello'), 'from an object');
  assert('modules: unknown module throws TypeError',
    thrown(() => modules.get('does-not-exist')) instanceof TypeError, true);

  const example = modules.get('example');
  assert('modules: example instanceof NativeModule & EventTarget',
    example instanceof NativeModule && example instanceof EventTarget, true);
  assert('modules: example sync/async/events metadata frozen',
    Object.isFrozen(example.methods) && Object.isFrozen(example.methods.sync) && Object.isFrozen(example.events),
    true);

  const nums = example.call('numbers');
  assert('modules: example sync numbers call', Array.isArray(nums) && nums.join(',') === '1,2,1.5,2.5', true);

  const buf = new Uint8Array([10, 20, 30, 40]);
  const echoed = /** @type {any} */ (await example.callAsync('echoLater', { arr: buf, ok: true }, 5));
  assert('modules: async binary ArrayBuffer roundtrip',
    echoed && typeof echoed === 'object' && echoed.ok === true && echoed.arr instanceof ArrayBuffer &&
    Array.from(new Uint8Array(echoed.arr)).join(',') === '10,20,30,40',
    true);

  const syncMix = thrown(() => example.call('echoLater'));
  assert('modules: calling async method via call() throws TypeError', syncMix instanceof TypeError, true);

  const eNonPlain = thrown(() => example.call('numbers', /** @type {any} */ (new Date())));
  assert('modules: non-plain argument rejects DataCloneError',
    eNonPlain instanceof DOMException && eNonPlain.name === 'DataCloneError',
    true);

  const eFail = thrown(() => example.call('fail', 'AuthError', 'bad token', 401));
  assert('modules: NativeModuleException carries custom name & code',
    eFail instanceof Error && eFail.name === 'AuthError' && /** @type {any} */ (eFail).code === 401, true);

  const eLink = await thrownAsync(() => example.callAsync('throwErrorAsync'));
  assert('modules: async UnsatisfiedLinkError preserves error name',
    eLink instanceof Error && eLink.name === 'UnsatisfiedLinkError', true);

  let ticks = 0;
  let tickVal = 0;
  /** @param {Event} e */
  const onTick = (e) => {
    ticks++;
    tickVal = /** @type {CustomEvent} */ (e).detail?.n || 0;
  };
  example.addEventListener('tick', onTick);
  example.call('emit', 'tick', { n: 7 });
  await new Promise((r) => setTimeout(r, 60));
  example.removeEventListener('tick', onTick);
  assert('modules: tick event delivered from native module', ticks === 1 && tickVal === 7, true);

  // ---------- 2. Autofill ----------
  const et = new EditText(activity);
  assert('autofill: default autofillHints is frozen empty array',
    Array.isArray(et.autofillHints) && et.autofillHints.length === 0 && Object.isFrozen(et.autofillHints),
    true);
  et.autofillHints = ['username', 'customHint'];
  assert('autofill: autofillHints roundtrip', et.autofillHints.join(','), 'username,customHint');
  assert('autofill: empty string hint throws TypeError',
    thrown(() => { et.autofillHints = ['username', '']; }) instanceof TypeError, true);
  et.autofillHints = [];

  const plainView = new View(activity);
  assert('autofill: plain View default importantForAutofill is auto', plainView.importantForAutofill, 'auto');
  et.importantForAutofill = 'noExcludeDescendants';
  assert('autofill: importantForAutofill roundtrip', et.importantForAutofill, 'noExcludeDescendants');

  const am = activity.autofillManager;
  assert('autofill: activity.autofillManager instanceof AutofillManager', am instanceof AutofillManager, true);
  assert('autofill: autofillManager singleton per activity', activity.autofillManager === am, true);
  assert('autofill: boolean flags are booleans',
    typeof am.isEnabled === 'boolean' && typeof am.hasEnabledAutofillServices === 'boolean' &&
    typeof am.isAutofillSupported === 'boolean',
    true);

  const eDetached = thrown(() => am.requestAutofill(et));
  assert('autofill: requestAutofill on detached view throws InvalidStateError',
    eDetached instanceof DOMException && eDetached.name === 'InvalidStateError',
    true);

  const root = new FrameLayout(activity);
  root.addView(et, new FrameLayoutParams(FrameLayoutParams.MATCH_PARENT, FrameLayoutParams.WRAP_CONTENT));
  const laidOut = new Promise((resolve) => {
    et.addEventListener('layout', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), 3000);
  });
  activity.setContentView(root);
  await laidOut;

  am.requestAutofill(et);
  am.cancel();
  am.commit();
  assert('autofill: requestAutofill/cancel/commit on attached view succeeded', true, true);
}
