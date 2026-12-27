import { assert, caught } from '../support.js';

export function stepLayoutAndScroll() {
  console.log('--- AutoLayout, NSStackView & NSScrollView ---');

  try {
    const win = new NSWindow(
      new CGRect(0, 0, 320, 240),
      { styleMask: ['titled', 'closable'], backing: 'buffered', defer: false }
    );
    const content = /** @type {NSView} */ (win.contentView);

    const scroll = new NSScrollView(new CGRect(0, 0, 320, 240));
    scroll.translatesAutoresizingMaskIntoConstraints = false;
    scroll.hasVerticalScroller = true;
    scroll.hasHorizontalScroller = false;
    scroll.autohidesScrollers = true;
    scroll.drawsBackground = true;
    scroll.backgroundColor = NSColor.controlBackgroundColor;
    scroll.borderType = 'no';
    assert('scroll.hasVerticalScroller', scroll.hasVerticalScroller, true);
    assert('scroll.hasHorizontalScroller', scroll.hasHorizontalScroller, false);
    assert('scroll.autohidesScrollers', scroll.autohidesScrollers, true);
    assert('scroll.borderType', scroll.borderType, 'no');

    content.addSubview(scroll);

    const stack = new NSStackView();
    stack.translatesAutoresizingMaskIntoConstraints = false;
    stack.orientation = 'vertical';
    stack.alignment = 'leading';
    stack.distribution = 'fill';
    stack.spacing = 12;
    stack.edgeInsets = new NSEdgeInsets(10, 16, 10, 16);
    assert('stack.orientation', stack.orientation, 'vertical');
    assert('stack.spacing', stack.spacing, 12);
    assert('stack.edgeInsets.left', stack.edgeInsets.left, 16);

    const a = new NSView();
    a.translatesAutoresizingMaskIntoConstraints = false;
    const b = new NSView();
    b.translatesAutoresizingMaskIntoConstraints = false;
    stack.addArrangedSubview(a);
    stack.insertArrangedSubview(b, { atIndex: 0 });
    assert('stack.views[0] === b after insert at 0', stack.views[0], b);
    stack.removeArrangedSubview(b);
    b.removeFromSuperview();
    assert('stack.views length after remove', stack.views.length, 1);

    scroll.documentView = stack;
    assert('scroll.documentView === stack', scroll.documentView, stack);

    const guide = new NSLayoutGuide();
    content.addLayoutGuide(guide);
    assert('content.layoutGuides includes guide', content.layoutGuides.includes(guide), true);

    const c1 = scroll.topAnchor.constraintEqualToAnchor(content.topAnchor);
    const c2 = scroll.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor);
    const c3 = scroll.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor);
    const c4 = scroll.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor);
    const w = a.widthAnchor.constraintEqualToConstant(200);
    const h = a.heightAnchor.constraintEqualToConstant(44);
    assert('constraint.constant initially 200', w.constant, 200);
    w.priority = 750;
    assert('constraint.priority = 750', w.priority, 750);

    NSLayoutConstraint.activateConstraints([c1, c2, c3, c4, w, h]);
    assert('constraint.isActive after activate', w.isActive, true);
    win.layoutIfNeeded();
    assert('laid-out view width === 200', a.frame.width, 200);
    assert('laid-out view height === 44', a.frame.height, 44);
    assert('laid-out scroll width === 320', scroll.frame.width, 320);

    NSLayoutConstraint.deactivateConstraints([w]);
    assert('constraint.isActive after deactivate', w.isActive, false);
    assert('activateConstraints rejects non-array', caught(() => NSLayoutConstraint.activateConstraints(/** @type {any} */ (w))) instanceof TypeError, true);

    win.close();
  } catch (err) {
    assert('stepLayoutAndScroll unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
