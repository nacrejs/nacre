/// <reference types="@nacrejs/types/macos" />

export function createLabel(text: string, size = 13, bold = false, color = NSColor.labelColor): NSTextField {
  const tf = new NSTextField();
  tf.isEditable = false;
  tf.isBordered = false;
  tf.drawsBackground = false;
  tf.font = bold ? NSFont.boldSystemFontOfSize(size) : NSFont.systemFontOfSize(size);
  tf.textColor = color;
  tf.stringValue = text;
  return tf;
}

export function createButton(title: string, onClick: () => void): NSButton {
  const btn = new NSButton();
  btn.title = title;
  btn.bezelStyle = 'push';
  btn.addEventListener('action', onClick);
  return btn;
}

export function createWindowRoot(): { win: NSWindow; stack: NSStackView } {
  const win = new NSWindow(
    new CGRect(0, 0, 520, 420),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'TypeScript Task List';

  const scroll = new NSScrollView();
  scroll.hasVerticalScroller = true;
  scroll.drawsBackground = false;

  const stack = new NSStackView(new CGRect(0, 0, 500, 420));
  stack.orientation = 'vertical';
  stack.alignment = 'leading';
  stack.spacing = 12;
  stack.edgeInsets = new NSEdgeInsets(20, 20, 20, 20);

  scroll.documentView = stack;
  win.contentView = scroll;
  return { win, stack };
}
