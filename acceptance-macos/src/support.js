/** @param {unknown} value */
const show = (value) => {
  try { return String(value); } catch { return '(unprintable)'; }
};

/** @param {unknown} value */
const kind = (value) => (value === null ? 'null' : typeof value);

let asserted = 0;
let failed = 0;
export const assertStats = () => ({ asserts: asserted, failed });

/**
 * @param {string} label
 * @param {unknown} actual
 * @param {unknown} expected
 */
export function assert(label, actual, expected) {
  const passed = actual === expected ||
                 (typeof actual === 'number' && typeof expected === 'number' &&
                  Number.isNaN(actual) && Number.isNaN(expected));
  asserted++;
  if (passed) {
    console.log('  ✓ ' + label + ' = ' + show(actual));
    return;
  }
  failed++;
  let why = '';
  if (show(actual) === show(expected)) {
    why = kind(actual) !== kind(expected)
      ? ' (type mismatch: got ' + kind(actual) + ', expected ' + kind(expected) + ')'
      : ' (not the same object instance)';
  }
  console.log('  ✗ ' + label + ' = ' + show(actual) + ' (expected ' + show(expected) + why + ')');
}

/**
 * Runs fn and returns its thrown error or null.
 * @param {() => unknown} fn
 * @returns {Error | null}
 */
export function caught(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err instanceof Error ? err : new Error(String(err));
  }
}

/**
 * @param {() => Promise<unknown>} fn
 * @returns {Promise<Error | null>}
 */
export async function caughtAsync(fn) {
  try {
    await fn();
    return null;
  } catch (err) {
    return err instanceof Error ? err : new Error(String(err));
  }
}

/**
 * @param {EventTarget} target
 * @param {string} name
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
    return 'threw: ' + (err instanceof Error ? err.message : String(err));
  }
  return got === 1 ? 'once' : 'count:' + got;
}
