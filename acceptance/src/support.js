// Support functions shared by the steps.

/** @param {unknown} value */
const show = (value) => {
  try { return String(value); } catch { return '（写不成字符串的值）'; }
};

/** @param {unknown} value */
const kind = (value) => (value === null ? 'null' : typeof value);

// How many assertions this run made in total, and how many of them failed. After all steps finish,
// the entry point prints this in the end marker (see main.js); the outside runner knows from that
// line that "it is done"
let asserted = 0;
let failed = 0;
export const assertStats = () => ({ asserts: asserted, failed });

/** Major iOS version of the device currently running the acceptance suite. */
export const iosMajor = () => Number(UIDevice.currentDevice.systemVersion.split('.')[0]);

/** Whether the acceptance suite is running inside the iOS Simulator. */
export const isSimulator = () => application.info.DTPlatformName === 'iphonesimulator';

// Assertions must be able to fail: a "case" that only prints values guarantees nothing.
//
// The comparison is **strict equality**: different types are not equal, and two objects are equal
// only if they are the same object. It used to compare the two sides after converting them to
// strings, so assert(label, 1, '1') passed, and so did assert(label, { a: 1 }, { a: 2 }) (both
// sides were '[object Object]'). To compare content, spell out what is compared at the call site:
// join(',') for arrays, pick fields for objects, and String(x) for deliberate string comparison.
/**
 * @param {string} label
 * @param {unknown} actual
 * @param {unknown} expected
 */
export function assert(label, actual, expected) {
  // NaN equals NaN (=== disagrees); 0 equals -0 (Object.is disagrees)
  const passed = actual === expected ||
                 (typeof actual === 'number' && typeof expected === 'number' &&
                  Number.isNaN(actual) && Number.isNaN(expected));
  asserted++;
  if (passed) {
    console.log('  ✓ ' + label + ' = ' + show(actual));
    return;
  }
  failed++;
  // Both sides print the same yet it failed: "expected 1" alone does not show what is wrong, so
  // state the reason
  let why = '';
  if (show(actual) === show(expected)) {
    why = kind(actual) !== kind(expected)
      ? '；写出来一样，类型不同：得到的是 ' + kind(actual) + '，期望的是 ' + kind(expected)
      : '；写出来一样，但不是同一个对象';
  }
  console.log('  ✗ ' + label + ' = ' + show(actual) + '（期望 ' + show(expected) + why + '）');
}

// Run a custom event on an object using an event name it does not have: it can be registered,
// dispatching it ourselves is received, and after removal nothing is received. Unknown event
// names on native objects are not rejected; they are treated as custom events, same as
// EventTarget in browsers
/**
 * @param {EventTarget} target
 * @param {string} name
 * @returns {string} "收到一次" when everything is right
 */
export function customEventWorks(target, name) {
  let got = 0;
  const listener = () => { got++; };
  const loose = /** @type {any} */ (target);
  try {
    loose.addEventListener(name, listener);
    loose.dispatchEvent(new Event(name));
    loose.removeEventListener(name, listener);
    loose.dispatchEvent(new Event(name));
  } catch (err) {
    return '抛了：' + (err instanceof Error ? err.message : String(err));
  }
  return got === 1 ? '收到一次' : '收到 ' + got + ' 次';
}

// Force a full GC and wait for the cleanup callbacks to run. Returns whether the control was
// collected; if not, GC did not get to it, and the caller should report "unverified", not a pass.
//
// All three points were measured:
//   - FinalizationRegistry callbacks need a **full** GC, which creating small objects cannot
//     trigger. Large typed arrays count as off-heap memory, and 96 MB per beat forces one
//   - The callback is a task on V8's platform queue and only runs after a turn in which a native
//     event came in; a timer turn does not carry it. So each beat writes to local storage once and
//     lets the change event carry it
//   - A WeakRef cannot be polled as the control: deref() keeps the target alive until the end of
//     the current task
// How many collectGarbage calls have not settled yet. Heavy work that occupies the main thread (the
// comparisons of the two Intl steps) watches this number and waits for 0 before starting: the GC
// checks rely on "nobody allocating heavily during this time", and with heavy work nearby they
// either fail or report unverified
let garbageProbes = 0;
export const garbageProbesInFlight = () => garbageProbes;

/**
 * @param {number} [limitMs]
 * @returns {Promise<boolean>}
 */
export function collectGarbage(limitMs = 10000) {
  garbageProbes++;
  return new Promise((resolve) => {
    const { storage } = application;
    const tickKey = 'nacre.acceptance.gcTick';
    const noop = () => {};
    let collected = false;
    let extra = 0;
    const registry = new FinalizationRegistry(() => { collected = true; });
    (() => { registry.register({}, 0); })();
    storage.addEventListener('change', noop);
    const t0 = performance.now();
    let tick = 0;
    const step = () => {
      // Someone has to hold the registry: if it gets collected itself, the callbacks never come
      if (registry === null) return;
      // The control's callback has run, but other registries' callbacks may be queued a few turns
      // later: carry a few more beats
      if (collected) extra++;
      if (extra > 6 || performance.now() - t0 > limitMs) {
        storage.removeEventListener('change', noop);
        storage.remove(tickKey);
        garbageProbes--;
        resolve(collected);
        return;
      }
      if (!collected) {
        for (let i = 0; i < 24; i++) new Uint8Array(4 << 20);
        for (let i = 0; i < 20; i++) {
          /** @type {object[]} */ const junk = [];
          for (let j = 0; j < 3000; j++) junk.push({ i, j, s: 'x'.repeat(16) + j });
        }
      }
      storage.set(tickKey, tick++);
      setTimeout(step, 50);
    };
    // The first beat is also queued into the next task rather than run in the caller's turn. The
    // caller has often just called deref() on some WeakRef, so its target is kept alive during that
    // task; if the first beat forced GC, the control would be collected but the object under test
    // not, and no second GC would come after
    setTimeout(step, 0);
  });
}

/** The expected result after writing an invalid value to an enum property; used with enumIgnored. */
export const ENUM_IGNORED = '值不变，警告 1 条';

/**
 * An enum property written with an unrecognized value: does not throw, logs one warning, the value
 * stays unchanged. Do one write and describe what actually happened in one sentence; when
 * everything follows the rule it is exactly ENUM_IGNORED.
 * @param {() => void} write performs the write
 * @param {() => unknown} read reads the property
 * @returns {string}
 */
export function enumIgnored(write, read) {
  /** @param {unknown} v */
  const show = (v) => (Array.isArray(v) ? '[' + v.join(',') + ']' : String(v));
  const before = show(read());
  /** @type {string[]} */
  const warnings = [];
  const original = console.warn;
  console.warn = (...args) => { warnings.push(args.map(String).join(' ')); };
  try {
    write();
  } catch (err) {
    return '抛了 ' + (err instanceof Error ? err.name + ': ' + err.message : String(err)).slice(0, 90);
  } finally {
    console.warn = original;
  }
  const after = show(read());
  const relevant = warnings.filter((w) => w.includes('expected one of'));
  return (after === before ? '值不变' : '值变成了 ' + after + '（原来是 ' + before + '）') +
         '，警告 ' + relevant.length + ' 条';
}
