/// <reference types="@nacrejs/types/macos" />
import { assertStats } from './support.js';
import { markDidFinishLaunching, stepCoreAndApp } from './steps/core-and-app.js';
import { stepScreenAndWindow } from './steps/screen-and-window.js';
import { stepViewAndLayer } from './steps/view-and-layer.js';
import { stepLayoutAndScroll } from './steps/layout-and-scroll.js';
import { stepControlsMenuStyle } from './steps/controls-menu-style.js';
import { stepInputAndGestures } from './steps/input-and-gestures.js';
import { stepMediaAppearancePasteboard } from './steps/media-appearance-pasteboard.js';
import { stepAttributedTextView } from './steps/attributed-textview.js';
import { stepDesktopPanelsWorkspace } from './steps/desktop-panels-workspace.js';
import { stepGraphicsAndAnimation } from './steps/graphics-animation.js';
import { stepSplitTableWeb } from './steps/split-table-web.js';
import { stepDragging } from './steps/dragging.js';

let showcaseWindow = null;

/** @param {string} summaryText */
function mountShowcase(summaryText) {
  if (typeof NSWindow !== 'function' || typeof NSScrollView !== 'function' || typeof NSStackView !== 'function') {
    return;
  }
  const win = new NSWindow(
    new CGRect(0, 0, 560, 360),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  showcaseWindow = win;
  win.title = 'Nacre macOS MVP';
  const content = /** @type {NSView} */ (win.contentView);
  const stack = new NSStackView();
  stack.translatesAutoresizingMaskIntoConstraints = false;
  stack.orientation = 'vertical';
  stack.alignment = 'leading';
  stack.spacing = 12;
  stack.edgeInsets = new NSEdgeInsets(20, 20, 20, 20);

  const label = new NSTextField();
  label.isEditable = false;
  label.isBordered = false;
  label.drawsBackground = false;
  label.font = NSFont.boldSystemFontOfSize(16);
  label.stringValue = summaryText;

  const input = new NSTextField();
  input.placeholderString = 'Type here to test NSTextField';

  const button = new NSButton();
  button.title = 'Click Me';
  button.bezelStyle = 'push';
  let clicks = 0;
  button.addEventListener('action', () => {
    clicks++;
    label.stringValue = summaryText + ' | Clicks: ' + clicks;
  });

  stack.addArrangedSubview(label);
  stack.addArrangedSubview(input);
  stack.addArrangedSubview(button);
  content.addSubview(stack);

  NSLayoutConstraint.activateConstraints([
    stack.topAnchor.constraintEqualToAnchor(content.topAnchor),
    stack.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor),
    stack.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor),
    input.widthAnchor.constraintEqualToConstant(280),
  ]);

  win.center();
  win.makeKeyAndOrderFront(null);
}

application.addEventListener('applicationdidfinishlaunching', async () => {
  markDidFinishLaunching();

  await stepCoreAndApp();
  await stepScreenAndWindow();
  stepViewAndLayer();
  stepLayoutAndScroll();
  await stepControlsMenuStyle();
  await stepInputAndGestures();
  await stepMediaAppearancePasteboard();
  await stepAttributedTextView();
  await stepDesktopPanelsWorkspace();
  await stepGraphicsAndAnimation();
  await stepSplitTableWeb();
  stepDragging();

  const { asserts, failed } = assertStats();
  const passed = asserts - failed;
  const summary = failed === 0
    ? `Acceptance passed (${passed} passed, 0 failed)`
    : `Acceptance failed (${passed} passed, ${failed} failed)`;
  mountShowcase(summary);
  console.log(summary);
});
