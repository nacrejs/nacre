/// <reference types="@nacrejs/types/macos" />
// Layout on macOS: NSSplitView sidebar/detail, NSStackView distributions, Auto Layout anchors, and NSScrollView.

application.terminatesAfterLastWindowClosed = true;

/** @param {string} text @param {number} [size] @param {boolean} [bold] */
function label(text, size = 13, bold = false) {
  const tf = new NSTextField();
  tf.isEditable = false;
  tf.isBordered = false;
  tf.drawsBackground = false;
  tf.stringValue = text;
  tf.font = bold ? NSFont.boldSystemFontOfSize(size) : NSFont.systemFontOfSize(size);
  return tf;
}

/** @param {NSColor} color @param {string} caption */
function box(color, caption) {
  const v = new NSView();
  v.wantsLayer = true;
  if (v.layer) {
    v.layer.backgroundColor = color;
    v.layer.cornerRadius = 8;
  }
  const text = label(caption, 12, true);
  text.translatesAutoresizingMaskIntoConstraints = false;
  text.textColor = NSColor.whiteColor;
  v.addSubview(text);
  NSLayoutConstraint.activateConstraints([
    text.centerXAnchor.constraintEqualToAnchor(v.centerXAnchor),
    text.centerYAnchor.constraintEqualToAnchor(v.centerYAnchor),
  ]);
  return v;
}

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 720, 460),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'macOS Layout';
  win.minSize = new CGSize(520, 320);

  const split = new NSSplitView();
  split.isVertical = true;
  split.dividerStyle = 'thin';

  // Left pane: sidebar using NSVisualEffectView
  const sidebar = new NSVisualEffectView();
  sidebar.material = 'sidebar';
  const sideStack = new NSStackView();
  sideStack.translatesAutoresizingMaskIntoConstraints = false;
  sideStack.orientation = 'vertical';
  sideStack.alignment = 'leading';
  sideStack.spacing = 8;
  sideStack.edgeInsets = new NSEdgeInsets(16, 16, 16, 16);
  sideStack.addArrangedSubview(label('Sidebar', 15, true));
  for (const item of ['Centering', 'Equal Widths', 'Scroll Cards']) {
    sideStack.addArrangedSubview(label('• ' + item, 13, false));
  }
  sidebar.addSubview(sideStack);
  NSLayoutConstraint.activateConstraints([
    sideStack.topAnchor.constraintEqualToAnchor(sidebar.topAnchor),
    sideStack.leadingAnchor.constraintEqualToAnchor(sidebar.leadingAnchor),
    sideStack.trailingAnchor.constraintEqualToAnchor(sidebar.trailingAnchor),
    sidebar.widthAnchor.constraintGreaterThanOrEqualToConstant(160),
  ]);

  // Right pane: scrollable detail area
  const scroll = new NSScrollView();
  scroll.hasVerticalScroller = true;
  scroll.drawsBackground = false;

  const doc = new NSStackView(new CGRect(0, 0, 520, 500));
  doc.orientation = 'vertical';
  doc.alignment = 'leading';
  doc.spacing = 16;
  doc.edgeInsets = new NSEdgeInsets(20, 20, 20, 20);

  doc.addArrangedSubview(label('1. Equal-width row (fillEqually)', 14, true));
  const row = new NSStackView();
  row.orientation = 'horizontal';
  row.distribution = 'fillEqually';
  row.spacing = 10;
  row.addArrangedSubview(box(NSColor.systemBlueColor, 'Left'));
  row.addArrangedSubview(box(NSColor.systemGreenColor, 'Middle'));
  row.addArrangedSubview(box(NSColor.systemRedColor, 'Right'));
  doc.addArrangedSubview(row);

  doc.addArrangedSubview(label('2. Fixed height + centered card', 14, true));
  const card = box(NSColor.colorWithSRGBRed(0.45, { green: 0.3, blue: 0.85, alpha: 1 }), '420 × 80 fixed card');
  doc.addArrangedSubview(card);

  doc.addArrangedSubview(label('3. Spacer stack pushing to trailing edge', 14, true));
  const bar = new NSStackView();
  bar.orientation = 'horizontal';
  bar.addArrangedSubview(label('Leading label'));
  const spacer = new NSView();
  bar.addArrangedSubview(spacer);
  const btn = new NSButton();
  btn.title = 'Action';
  btn.bezelStyle = 'push';
  bar.addArrangedSubview(btn);
  doc.addArrangedSubview(bar);

  NSLayoutConstraint.activateConstraints([
    row.widthAnchor.constraintEqualToConstant(460),
    row.heightAnchor.constraintEqualToConstant(64),
    card.widthAnchor.constraintEqualToConstant(420),
    card.heightAnchor.constraintEqualToConstant(80),
    bar.widthAnchor.constraintEqualToConstant(460),
  ]);

  scroll.documentView = doc;
  split.addArrangedSubview(sidebar);
  split.addArrangedSubview(scroll);

  win.contentView = split;
  split.setPosition(180, { ofDividerAtIndex: 0 });
  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('layout example ready');
});
