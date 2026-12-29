/// <reference types="@nacrejs/types/macos" />
// Images and layers on macOS: NSImage from assets/, SF Symbols, CAGradientLayer, borders, and shadows.

application.terminatesAfterLastWindowClosed = true;

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 520, 380),
    { styleMask: ['titled', 'closable', 'miniaturizable'], backing: 'buffered', defer: false }
  );
  win.title = 'Images & Layers';
  const root = /** @type {NSView} */ (win.contentView);

  // Gradient card behind the photo
  const gradientCard = new NSView(new CGRect(30, 60, 220, 260));
  gradientCard.wantsLayer = true;
  const grad = new CAGradientLayer();
  grad.frame = new CGRect(0, 0, 220, 260);
  grad.colors = [NSColor.systemBlueColor, NSColor.systemGreenColor];
  grad.startPoint = new CGPoint(0, 0);
  grad.endPoint = new CGPoint(1, 1);
  grad.cornerRadius = 16;
  if (gradientCard.layer) {
    gradientCard.layer.addSublayer(grad);
    gradientCard.layer.shadowOpacity = 0.25;
    gradientCard.layer.shadowRadius = 12;
  }

  const photo = NSImage.imageWithContentsOfFile(application.fileSystem.assets + '/image/photo.png');
  const photoView = new NSImageView(new CGRect(16, 16, 188, 188));
  photoView.image = photo;
  photoView.imageScaling = 'scaleProportionallyUpOrDown';
  photoView.wantsLayer = true;
  if (photoView.layer) {
    photoView.layer.cornerRadius = 12;
    photoView.layer.masksToBounds = true;
    photoView.layer.borderWidth = 2;
    photoView.layer.borderColor = NSColor.whiteColor;
  }
  gradientCard.addSubview(photoView);

  // SF Symbol card on the right
  const sym = NSImage.imageWithSystemSymbolName('sparkles', { accessibilityDescription: 'Sparkles' });
  const symView = new NSImageView(new CGRect(290, 140, 180, 120));
  symView.image = sym;
  symView.imageScaling = 'scaleProportionallyUpOrDown';
  symView.contentTintColor = NSColor.systemRedColor;

  root.addSubview(gradientCard);
  root.addSubview(symView);

  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('image example ready');
});
