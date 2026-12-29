/// <reference types="@nacrejs/types/macos" />
// Gestures, animation, requestAnimationFrame, and NSView drag-and-drop on macOS.

application.terminatesAfterLastWindowClosed = true;

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 560, 400),
    { styleMask: ['titled', 'closable', 'miniaturizable'], backing: 'buffered', defer: false }
  );
  win.title = 'Gestures, Animation & Drop';
  const root = /** @type {NSView} */ (win.contentView);

  const info = new NSTextField();
  info.frame = new CGRect(20, 354, 520, 24);
  info.isEditable = false;
  info.isBordered = false;
  info.drawsBackground = false;
  info.stringValue = 'Drag the blue card, click the orange box, or drop text/files onto the dashed zone.';
  root.addSubview(info);

  // 1. Draggable card via NSPanGestureRecognizer
  const dragBox = new NSView(new CGRect(30, 220, 120, 90));
  dragBox.wantsLayer = true;
  if (dragBox.layer) {
    dragBox.layer.backgroundColor = NSColor.systemBlueColor;
    dragBox.layer.cornerRadius = 12;
  }
  const pan = new NSPanGestureRecognizer();
  let startOrigin = new CGPoint(30, 220);
  pan.addEventListener('began', () => {
    startOrigin = dragBox.frame.origin;
  });
  pan.addEventListener('changed', () => {
    const tr = pan.translationInView(root);
    dragBox.frame = new CGRect(startOrigin.x + tr.x, startOrigin.y + tr.y, 120, 90);
    info.stringValue = `Dragged to (${Math.round(dragBox.frame.x)}, ${Math.round(dragBox.frame.y)})`;
  });
  dragBox.addGestureRecognizer(pan);
  root.addSubview(dragBox);

  // 2. Click-animated card via NSAnimationContext + animator() & CASpringAnimation
  const pulseBox = new NSView(new CGRect(210, 220, 120, 90));
  pulseBox.wantsLayer = true;
  if (pulseBox.layer) {
    pulseBox.layer.backgroundColor = NSColor.systemRedColor;
    pulseBox.layer.cornerRadius = 12;
  }
  let expanded = false;
  const click = new NSClickGestureRecognizer();
  click.addEventListener('ended', () => {
    expanded = !expanded;
    NSAnimationContext.runAnimationGroup((ctx) => {
      ctx.duration = 0.25;
      ctx.allowsImplicitAnimation = true;
      pulseBox.animator().alphaValue = expanded ? 0.55 : 1.0;
      if (pulseBox.layer) {
        const spring = CASpringAnimation.animationWithKeyPath('cornerRadius');
        spring.fromValue = expanded ? 12 : 28;
        spring.toValue = expanded ? 28 : 12;
        spring.stiffness = 220;
        spring.damping = 14;
        spring.duration = spring.settlingDuration;
        pulseBox.layer.cornerRadius = expanded ? 28 : 12;
        pulseBox.layer.addAnimation(spring, { forKey: 'radius' });
      }
    });
  });
  pulseBox.addGestureRecognizer(click);
  root.addSubview(pulseBox);

  // 3. Drop target view using native NSDraggingDestination events
  const dropZone = new NSView(new CGRect(30, 30, 500, 140));
  dropZone.wantsLayer = true;
  if (dropZone.layer) {
    dropZone.layer.backgroundColor = NSColor.controlBackgroundColor;
    dropZone.layer.borderColor = NSColor.systemGrayColor;
    dropZone.layer.borderWidth = 2;
    dropZone.layer.cornerRadius = 12;
  }
  const dropLabel = new NSTextField();
  dropLabel.frame = new CGRect(16, 54, 468, 32);
  dropLabel.isEditable = false;
  dropLabel.isBordered = false;
  dropLabel.drawsBackground = false;
  dropLabel.alignment = 'center';
  dropLabel.stringValue = 'Drop text or a file URL here';
  dropZone.addSubview(dropLabel);

  dropZone.registerForDraggedTypes(['public.utf8-plain-text', 'public.file-url']);
  dropZone.addEventListener('draggingentered', (e) => {
    e.dropOperation = 'copy';
    if (dropZone.layer) dropZone.layer.borderColor = NSColor.systemGreenColor;
  });
  dropZone.addEventListener('draggingexited', () => {
    if (dropZone.layer) dropZone.layer.borderColor = NSColor.systemGrayColor;
  });
  dropZone.addEventListener('performdragoperation', (e) => {
    if (dropZone.layer) dropZone.layer.borderColor = NSColor.systemGrayColor;
    const pb = e.draggingPasteboard;
    if (!pb) {
      e.preventDefault();
      return;
    }
    const text = pb.stringForType('public.utf8-plain-text') || pb.stringForType('public.file-url') || '(unknown)';
    dropLabel.stringValue = 'Dropped: ' + text;
  });
  root.addSubview(dropZone);

  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('touch-animation example ready');
});
