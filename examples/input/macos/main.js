/// <reference types="@nacrejs/types/macos" />
// Input on macOS: NSTextField, editable rich NSTextView, NSMenu, and NSOpenPanel/NSSavePanel.

application.terminatesAfterLastWindowClosed = true;

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 560, 420),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'Text & File Panels';
  const root = /** @type {NSView} */ (win.contentView);

  const stack = new NSStackView();
  stack.translatesAutoresizingMaskIntoConstraints = false;
  stack.orientation = 'vertical';
  stack.alignment = 'leading';
  stack.spacing = 12;
  stack.edgeInsets = new NSEdgeInsets(20, 20, 20, 20);

  const singleLine = new NSTextField();
  singleLine.placeholderString = 'Single-line NSTextField';
  const status = new NSTextField();
  status.isEditable = false;
  status.isBordered = false;
  status.drawsBackground = false;
  status.textColor = NSColor.secondaryLabelColor;
  status.stringValue = 'Type above or edit notes below.';

  singleLine.addEventListener('change', () => {
    status.stringValue = `Field: "${singleLine.stringValue}"`;
  });

  // Multi-line NSTextView inside NSScrollView
  const editorScroll = new NSScrollView();
  editorScroll.hasVerticalScroller = true;
  editorScroll.borderType = 'bezel';

  const editor = new NSTextView(new CGRect(0, 0, 500, 180));
  editor.isEditable = true;
  editor.allowsUndo = true;
  editor.font = NSFont.systemFontOfSize(14);
  editor.string = 'Editable NSTextView with undo support.\nUse the buttons below to insert text or open a file panel.';
  editorScroll.documentView = editor;

  const insertBtn = new NSButton();
  insertBtn.title = 'Insert Timestamp';
  insertBtn.bezelStyle = 'push';
  insertBtn.addEventListener('action', () => {
    const stamp = new Date().toLocaleTimeString();
    editor.insertText(`\n[${stamp}] `, { replacementRange: editor.selectedRange });
  });

  const openBtn = new NSButton();
  openBtn.title = 'Open File…';
  openBtn.bezelStyle = 'push';
  openBtn.addEventListener('action', async () => {
    const panel = NSOpenPanel.openPanel();
    panel.canChooseFiles = true;
    panel.canChooseDirectories = false;
    panel.allowsMultipleSelection = false;
    const response = await panel.beginSheetModalForWindow(win);
    if (response === 'OK' && panel.URLs.length > 0) {
      status.stringValue = 'Picked: ' + panel.URLs[0].pathname;
    }
  });

  const btnRow = new NSStackView();
  btnRow.orientation = 'horizontal';
  btnRow.spacing = 10;
  btnRow.addArrangedSubview(insertBtn);
  btnRow.addArrangedSubview(openBtn);

  // Context menu attached directly to the editor
  const contextMenu = new NSMenu('Editor');
  const clearItem = new NSMenuItem('Clear Notes', '');
  clearItem.addEventListener('action', () => {
    editor.string = '';
    status.stringValue = 'Editor cleared from context menu';
  });
  contextMenu.addItem(clearItem);
  editor.menu = contextMenu;

  stack.addArrangedSubview(singleLine);
  stack.addArrangedSubview(status);
  stack.addArrangedSubview(editorScroll);
  stack.addArrangedSubview(btnRow);
  root.addSubview(stack);

  NSLayoutConstraint.activateConstraints([
    stack.topAnchor.constraintEqualToAnchor(root.topAnchor),
    stack.leadingAnchor.constraintEqualToAnchor(root.leadingAnchor),
    stack.trailingAnchor.constraintEqualToAnchor(root.trailingAnchor),
    stack.bottomAnchor.constraintEqualToAnchor(root.bottomAnchor),
    singleLine.widthAnchor.constraintEqualToConstant(320),
    editorScroll.widthAnchor.constraintEqualToConstant(520),
    editorScroll.heightAnchor.constraintGreaterThanOrEqualToConstant(180),
  ]);

  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('input example ready');
});
