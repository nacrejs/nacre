/// <reference types="@nacrejs/types/macos" />

application.addEventListener('applicationdidfinishlaunching', () => {
  const window = new NSWindow(
    new CGRect(0, 0, 640, 420),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  window.title = typeof application.info.name === 'string' && application.info.name
    ? application.info.name
    : 'Nacre';
  window.backgroundColor = NSColor.windowBackgroundColor;

  const content = window.contentView;
  if (content) {
    const label = new NSTextField();
    label.translatesAutoresizingMaskIntoConstraints = false;
    label.isEditable = false;
    label.isBordered = false;
    label.drawsBackground = false;
    label.font = NSFont.systemFontOfSize(24, { weight: 'semibold' });
    label.stringValue = 'Hello, Nacre!';
    content.addSubview(label);

    NSLayoutConstraint.activateConstraints([
      label.centerXAnchor.constraintEqualToAnchor(content.centerXAnchor),
      label.centerYAnchor.constraintEqualToAnchor(content.centerYAnchor),
    ]);
  }

  window.center();
  window.makeKeyAndOrderFront(null);
});
