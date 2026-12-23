/// <reference types="@nacrejs/types" />
// Native modules on iOS: run `npm run build:module` before `npm start` (see ../README.md).
// Demonstrates checking module availability, sync calls/throws, async Promises/rejections, and events.

application.addEventListener('sceneconnect', (e) => {
  const { status, label, button, show, describe } = layoutPage(e.scene);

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
  const ticks = label('Ticks: none yet', 17, UIColor.labelColor);
  greeter.addEventListener('tick', (event) => {
    const { count } = /** @type {{ count: number }} */ (event.detail);
    ticks.text = 'Ticks: ' + count;
  });
  let ticking = false;
  const toggle = button('Start ticking', () => {
    ticking = !ticking;
    greeter.call(ticking ? 'startTicking' : 'stopTicking');
    toggle.setTitle(ticking ? 'Stop ticking' : 'Start ticking', { forState: ['normal'] });
    console.log(ticking ? 'ticking started' : 'ticking stopped');
  });

  console.log('native-module example ready');
});

// ---- Page layout ----
/** @param {UIWindowScene} scene */
function layoutPage(scene) {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 12;
  column.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(column);
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    column.topAnchor.constraintEqualToAnchor(safe.topAnchor, { constant: 24 }),
    column.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 20 }),
    column.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -20 }),
  ]);

  /** @param {string} text @param {number} size @param {UIColor} color */
  const label = (text, size, color) => {
    const view = new UILabel();
    view.text = text;
    view.font = UIFont.systemFontOfSize(size, { weight: size > 20 ? 'bold' : 'regular' });
    view.textColor = color;
    view.numberOfLines = 0;
    column.addArrangedSubview(view);
    return view;
  };
  /** @param {string} title @param {() => void} onClick */
  const button = (title, onClick) => {
    const view = UIButton.buttonWithType('system');
    view.setTitle(title, { forState: ['normal'] });
    view.contentHorizontalAlignment = 'leading';
    view.addEventListener('click', onClick);
    column.addArrangedSubview(view);
    return view;
  };

  label('Native module', 28, UIColor.labelColor);
  const status = label('', 15, UIColor.secondaryLabelColor);
  const output = label('Tap a button below.', 17, UIColor.labelColor);
  /** @param {string} text */
  const show = (text) => { output.text = text; console.log(text); };
  /** @param {unknown} error */
  const describe = (error) => {
    const e = /** @type {NativeModuleError} */ (error);
    return e.name + ': ' + e.message + (e.code === undefined ? '' : ' (code ' + e.code + ')');
  };
  return { status, label, button, show, describe };
}
