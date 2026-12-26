// The part shared by the two Intl steps: the same case table runs once in this device's web page
// and once in the runtime, and the results are compared one by one.
//
// This is what "consistent with the Web" checks. The expected values aren't stored in the
// repository but taken live from the web page, so the check still holds with a different system
// version or a different system language.
import { intlRunCase } from './intl-number-cases.js';
import { garbageProbesInFlight, iosMajor } from '../support.js';

const sleep = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));

// These tens of thousands of comparisons take over ten seconds on the main thread. They must not
// compete with other steps: a few assertions in the acceptance suite are timing-sensitive (whether
// the file write or the timer goes first, whether GC catches up), and when the main thread is busy
// they can only report "unverified"; the first version pushed out three existing assertions exactly
// that way. So:
//   1. Queue up: finish one table before starting the next
//   2. Start only after the earlier steps finish and the main thread is idle: the lifecycle step's
//      GC check is over, no GC probe is in progress, and a 100 ms timer has fired on time for 2
//      seconds straight.
//      Waiting for "idle for 2 seconds" alone isn't enough: the GC check itself has 3 seconds of
//      idle waiting, and the comparisons would slip in
//   3. Run in time slices of 6 ms each, yielding in between
/** @type {Promise<void>} */
let queue = Promise.resolve();
async function whenQuiet() {
  let calm = 0;
  let last = performance.now();
  while (calm < 20) {
    await sleep(100);
    const now = performance.now();
    calm = now - last - 100 < 15 && garbageProbesInFlight() === 0 ? calm + 1 : 0;
    last = now;
  }
}

// Resolves when every queued comparison is done (or threw midway). The entry point uses it to judge
// "finished"
export const comparisonsDone = () => queue;

/**
 * @param {object} o
 * @param {(label: string, actual: unknown, expected: unknown) => void} o.assert
 * @param {UIView} o.host where the invisible web view goes
 * @param {UILabel} o.status progress is written here
 * @param {string} o.name what to call it in the log
 * @param {() => [string, () => unknown][]} o.casesFn a self-contained case-table function (sent
 *   into the web page via toString)
 * @param {Promise<void>} [o.after] start only once this resolves (the timing-sensitive steps before
 *   it)
 * @param {(label: string) => { key: string, expected?: string }} o.classify
 *        which group this case belongs to; if expected is given, don't compare with the web page
 *        but assert it equals expected (the ones deliberately not supported)
 */
export function compareWithWebPage({ assert, host, status, name, casesFn, classify, after }) {
  const web = new WKWebView();
  web.frame = new CGRect(0, 0, 4, 4);
  web.isHidden = true;
  host.addSubview(web);

  status.text = '排着队，等别的步骤跑完';
  if (iosMajor() < 26) {
    status.text = 'iOS 26 以下系统 WebView 的 ICU 版本较旧，与网页逐条比对跳过';
    console.log('  ! ' + name + '：iOS ' + UIDevice.currentDevice.systemVersion +
                ' 系统的 WebView ICU 与 V8 不同，与网页逐条比对未验证');
    return;
  }
  const run = async () => {
    if (after) await after;
    await whenQuiet();
    // Web page side: the whole table runs at once in the web page (that's another process, so it
    // doesn't take our thread)
    await new Promise((resolve) => {
      const done = () => { web.removeEventListener('finish', done); resolve(undefined); };
      web.addEventListener('finish', done);
      web.loadRequest('about:blank');
    });
    // We deliberately don't follow the web page on the default locale (see the note on loc() in the
    // case table): hand the default locale the runtime got over to the web page, and the cases that
    // depend on the default locale use it there instead
    const systemLocale = new Intl.NumberFormat().resolvedOptions().locale;
    const source =
      '(function () {' +
      '  var __nacreDefaultLocale = ' + JSON.stringify(systemLocale) + ';' +
      '  var run = ' + intlRunCase.toString() + ';' +
      '  var cases = (' + casesFn.toString() + ')();' +
      '  var out = [];' +
      '  for (var i = 0; i < cases.length; i++) out.push(run(cases[i][1]));' +
      '  return out;' +
      '})()';
    const theirs = /** @type {string[]} */ (await web.evaluateJavaScript(source));
    web.removeFromSuperview();

    // Runtime side: the same table, run in time slices
    const cases = casesFn();
    assert('网页和运行时拿到的是同一张表', theirs.length, cases.length);
    /** @type {string[]} */
    const mine = [];
    while (mine.length < cases.length) {
      const sliceStart = performance.now();
      while (mine.length < cases.length && performance.now() - sliceStart < 6) {
        mine.push(intlRunCase(cases[mine.length][1]));
      }
      status.text = '比对中 ' + mine.length + ' / ' + cases.length;
      await sleep(0);
    }

    // Report by group
    /** @type {Map<string, { total: number, wrong: string[] }>} */
    const groups = new Map();
    let compared = 0;
    for (let i = 0; i < cases.length; i++) {
      const label = cases[i][0];
      const { key, expected: fixed } = classify(label);
      let group = groups.get(key);
      if (!group) { group = { total: 0, wrong: [] }; groups.set(key, group); }
      group.total++;
      const expected = fixed === undefined ? theirs[i] : fixed;
      if (fixed === undefined) compared++;
      if (mine[i] !== expected) {
        group.wrong.push(label + ' → 得到「' + mine[i] + '」，应该是「' + expected + '」');
      }
    }
    let wrongTotal = 0;
    for (const [key, group] of groups) {
      wrongTotal += group.wrong.length;
      assert(key + '（' + group.total + ' 条里不同的）', group.wrong.length, 0);
      for (const line of group.wrong.slice(0, 3)) console.log('      ' + line);
    }
    status.text = wrongTotal === 0
      ? '和网页逐条相同：' + compared + ' 条'
      : '有 ' + wrongTotal + ' 条和网页不同，见日志';
    console.log('  ' + (wrongTotal === 0 ? '✓' : '✗') + ' ' + name + ' 比对完了：' +
                compared + ' 条和网页比，' + (cases.length - compared) + ' 条断言抛');
  };
  queue = queue.then(run).catch((err) => {
    status.text = '比对没跑完，见日志';
    console.log('  ✗ ' + name + ' 的比对抛了:', err && err.message);
  });
}
