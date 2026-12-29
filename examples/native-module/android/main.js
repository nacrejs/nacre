/// <reference types="@nacrejs/types/android" />
// Native modules on Android: run `npm run build:module` before `npm start` (see ../README.md).
// Demonstrates checking module availability, sync calls/throws, async Promises/rejections, and events.

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} n */
  const dp = (n) => Math.round(n * activity.density);
  const { status, label, button, show, describe } = layoutPage(activity, dp);

  // 1. Check whether the native module is built into the app before getting it
  if (!application.nativeModules.has('greeter')) {
    status.text = 'The greeter module is not in this app. Run npm run build:module, then npm start again.';
    console.warn('the greeter module is missing: run npm run build:module, then npm start again');
    return;
  }

  const greeter = application.nativeModules.get('greeter');
  status.text = 'Registered modules: ' + application.nativeModules.names.join(', ') +
                '\nSync: ' + greeter.methods.sync.join(', ') + '\nAsync: ' + greeter.methods.async.join(', ');

  // 2. Synchronous call & synchronous native error
  button('greet("Ada")', () => show(String(greeter.call('greet', 'Ada'))));
  button('greet("") — throws', () => {
    try {
      greeter.call('greet', '');
    } catch (error) {
      show('Caught ' + describe(error));
    }
  });

  // 3. Asynchronous Promise (runs on a background thread without blocking UI)
  button('countPrimes(10,000,000)', () => {
    show('Counting on a background thread…');
    greeter.callAsync('countPrimes', 10_000_000).then((result) => {
      const { count, milliseconds } = /** @type {{ count: number, milliseconds: number }} */ (result);
      show(count.toLocaleString() + ' primes below 10,000,000, in ' + milliseconds + ' ms');
    }, (error) => show('Failed: ' + describe(error)));
  });
  button('countPrimes(1e9) — rejects', () => {
    greeter.callAsync('countPrimes', 1e9).catch((error) => show('Rejected with ' + describe(error)));
  });

  // 4. Native events emitted by the module
  const ticks = label('Ticks: none yet', 17, 0xff202020);
  greeter.addEventListener('tick', (event) => {
    const { count } = /** @type {{ count: number }} */ (event.detail);
    ticks.text = 'Ticks: ' + count;
  });
  let ticking = false;
  const toggle = button('Start ticking', () => {
    ticking = !ticking;
    greeter.call(ticking ? 'startTicking' : 'stopTicking');
    toggle.text = ticking ? 'Stop ticking' : 'Start ticking';
    console.log(ticking ? 'ticking started' : 'ticking stopped');
  });

  console.log('native-module example ready');
});

// ---- Page layout ----
/** @param {Activity} activity @param {(n: number) => number} dp */
function layoutPage(activity, dp) {
  const column = new LinearLayout(activity);
  column.orientation = 'vertical';
  column.setPadding(dp(20), dp(24), dp(20), dp(24));

  const scroller = new ScrollView(activity);
  scroller.background = new ColorDrawable(Color.WHITE);
  scroller.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

  /** @param {WindowInsets} wi */
  const applyInsets = (wi) => {
    const bars = wi.getInsets(WindowInsetsType.systemBars());
    const cutout = wi.getInsets(WindowInsetsType.displayCutout());
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    scroller.setPadding(side, Math.max(bars.top, cutout.top), side, bars.bottom);
  };
  scroller.addEventListener('insetschange', (ev) => applyInsets(ev.insets));
  activity.setContentView(scroller);
  if (scroller.rootWindowInsets) applyInsets(scroller.rootWindowInsets);
  scroller.requestApplyInsets();

  const pressedOverlay = new ColorDrawable(0x201a5fb4);

  /** @param {string} text @param {number} size @param {number} color */
  function label(text, size, color) {
    const view = new TextView(activity);
    view.text = text;
    view.textSize = dp(size);
    view.setTextColor(color);
    const lp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
    lp.setMargins(0, dp(12), 0, 0);
    column.addView(view, lp);
    return view;
  }

  /** @param {string} title @param {() => void} onClick */
  function button(title, onClick) {
    const view = new TextView(activity);
    view.text = title;
    view.textSize = dp(17);
    view.setTextColor(0xff1a5fb4);
    view.setPadding(0, dp(10), 0, dp(10));
    view.addEventListener('touchstart', () => { view.foreground = pressedOverlay; });
    view.addEventListener('touchend', () => { view.foreground = null; });
    view.addEventListener('touchcancel', () => { view.foreground = null; });
    view.addEventListener('click', onClick);
    column.addView(view, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
    return view;
  }

  label('Native module', 28, 0xff202020);
  const status = label('', 14, 0xff666666);
  const output = label('Tap a button below.', 17, 0xff202020);
  /** @param {string} text */
  const show = (text) => { output.text = text; console.log(text); };
  /** @param {unknown} error */
  const describe = (error) => {
    const e = /** @type {NativeModuleError} */ (error);
    return e.name + ': ' + e.message + (e.code === undefined ? '' : ' (code ' + e.code + ')');
  };
  return { status, label, button, show, describe };
}
