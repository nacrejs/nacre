/// <reference types="@nacrejs/types/macos" />
import { App } from './App.jsx';
import { render, unmount } from './reconciler.js';

application.terminatesAfterLastWindowClosed = true;

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 520, 540),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'React on macOS';

  const scroll = new NSScrollView();
  scroll.hasVerticalScroller = true;
  scroll.drawsBackground = false;

  const root = new NSStackView(new CGRect(0, 0, 500, 520));
  root.orientation = 'vertical';
  root.alignment = 'leading';
  root.spacing = 12;
  root.edgeInsets = new NSEdgeInsets(20, 20, 20, 20);

  scroll.documentView = root;
  win.contentView = scroll;

  render(<App />, root);
  win.addEventListener('windowwillclose', () => unmount(root));
  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('react example ready');
});
