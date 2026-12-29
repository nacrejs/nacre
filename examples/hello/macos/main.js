/// <reference types="@nacrejs/types/macos" />
// Minimal macOS app: a centered stack in an NSWindow with a button click counter.

application.terminatesAfterLastWindowClosed = true;

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 480, 320),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'Hello Nacre macOS';
  const content = /** @type {NSView} */ (win.contentView);

  const stack = new NSStackView();
  stack.translatesAutoresizingMaskIntoConstraints = false;
  stack.orientation = 'vertical';
  stack.alignment = 'centerX';
  stack.spacing = 14;

  const title = new NSTextField();
  title.isEditable = false;
  title.isBordered = false;
  title.drawsBackground = false;
  title.font = NSFont.systemFontOfSize(26, { weight: 'bold' });
  title.stringValue = 'Hello, Nacre!';

  const countLabel = new NSTextField();
  countLabel.isEditable = false;
  countLabel.isBordered = false;
  countLabel.drawsBackground = false;
  countLabel.textColor = NSColor.secondaryLabelColor;
  countLabel.font = NSFont.monospacedSystemFontOfSize(14, { weight: 'regular' });
  countLabel.stringValue = 'Clicks: 0';

  let clicks = 0;
  const button = new NSButton();
  button.title = 'Click Me';
  button.bezelStyle = 'push';
  button.addEventListener('action', () => {
    clicks += 1;
    countLabel.stringValue = 'Clicks: ' + clicks;
  });

  stack.addArrangedSubview(title);
  stack.addArrangedSubview(countLabel);
  stack.addArrangedSubview(button);
  content.addSubview(stack);

  NSLayoutConstraint.activateConstraints([
    stack.centerXAnchor.constraintEqualToAnchor(content.centerXAnchor),
    stack.centerYAnchor.constraintEqualToAnchor(content.centerYAnchor),
  ]);

  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('hello example ready');
});
