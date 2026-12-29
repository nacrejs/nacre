/// <reference types="@nacrejs/types/macos" />
// Native modules on macOS: run `npm run build:module` before `npm start`.

application.terminatesAfterLastWindowClosed = true;

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 540, 380),
    { styleMask: ['titled', 'closable', 'miniaturizable'], backing: 'buffered', defer: false }
  );
  win.title = 'Native Module (macOS)';
  const root = /** @type {NSView} */ (win.contentView);

  const stack = new NSStackView();
  stack.translatesAutoresizingMaskIntoConstraints = false;
  stack.orientation = 'vertical';
  stack.alignment = 'leading';
  stack.spacing = 10;
  stack.edgeInsets = new NSEdgeInsets(20, 20, 20, 20);

  /** @param {string} text @param {number} [size] @param {boolean} [bold] */
  const label = (text, size = 13, bold = false) => {
    const tf = new NSTextField();
    tf.isEditable = false;
    tf.isBordered = false;
    tf.drawsBackground = false;
    tf.font = bold ? NSFont.boldSystemFontOfSize(size) : NSFont.systemFontOfSize(size);
    tf.stringValue = text;
    stack.addArrangedSubview(tf);
    return tf;
  };
  /** @param {string} title @param {() => void} onClick */
  const button = (title, onClick) => {
    const btn = new NSButton();
    btn.title = title;
    btn.bezelStyle = 'push';
    btn.addEventListener('action', onClick);
    stack.addArrangedSubview(btn);
    return btn;
  };

  label('Native module', 20, true);
  const status = label('');
  const output = label('Click a button below.');

  if (!application.nativeModules.has('greeter')) {
    status.stringValue = 'The greeter module is missing. Run npm run build:module, then npm start.';
    win.center();
    win.makeKeyAndOrderFront(null);
    return;
  }

  const greeter = application.nativeModules.get('greeter');
  status.stringValue = 'Registered: ' + application.nativeModules.names.join(', ') +
                       '\nSync: ' + greeter.methods.sync.join(', ') +
                       '\nAsync: ' + greeter.methods.async.join(', ');

  button('greet("Ada")', () => {
    output.stringValue = String(greeter.call('greet', 'Ada'));
  });
  button('greet("") — throws', () => {
    try {
      greeter.call('greet', '');
    } catch (e) {
      output.stringValue = 'Caught ' + (e instanceof Error ? e.name + ': ' + e.message : String(e));
    }
  });
  button('countPrimes(10,000,000)', () => {
    output.stringValue = 'Counting on background thread…';
    greeter.callAsync('countPrimes', 10_000_000).then((res) => {
      const { count, milliseconds } = /** @type {{ count: number, milliseconds: number }} */ (res);
      output.stringValue = `${count.toLocaleString()} primes in ${milliseconds} ms`;
    }, (e) => {
      output.stringValue = 'Rejected: ' + String(e);
    });
  });

  const ticks = label('Ticks: 0');
  greeter.addEventListener('tick', (ev) => {
    const { count } = /** @type {{ count: number }} */ (ev.detail);
    ticks.stringValue = 'Ticks: ' + count;
  });
  let ticking = false;
  const toggle = button('Start ticking', () => {
    ticking = !ticking;
    greeter.call(ticking ? 'startTicking' : 'stopTicking');
    toggle.title = ticking ? 'Stop ticking' : 'Start ticking';
  });

  root.addSubview(stack);
  NSLayoutConstraint.activateConstraints([
    stack.topAnchor.constraintEqualToAnchor(root.topAnchor),
    stack.leadingAnchor.constraintEqualToAnchor(root.leadingAnchor),
    stack.trailingAnchor.constraintEqualToAnchor(root.trailingAnchor),
  ]);

  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('native-module example ready');
});
