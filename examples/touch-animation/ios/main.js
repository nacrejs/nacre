/// <reference types="@nacrejs/types" />
// Touch and animation on iOS: tap button, drag/pinch with spring return, property animation, CADisplayLink.

application.addEventListener('sceneconnect', (e) => {
  const container = layoutPage(e.scene);

  // 1. Tap: UIButton handles pressed dimming automatically
  const button = center(UIButton.buttonWithType('system'), section(container, '1. Tap', 96), 220, 56);
  button.setTitle('Tap me', { forState: ['normal'] });
  button.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
  button.backgroundColor = UIColor.systemBlueColor;
  let taps = 0;
  button.addEventListener('click', () => {
    taps += 1;
    button.setTitle(`Tapped ${taps} ${taps === 1 ? 'time' : 'times'}`, { forState: ['normal'] });
    console.log(`tapped ${taps} times`);
  });

  // 2. Drag & pinch gestures with a spring return on release
  const stage = section(container, '2. Drag and pinch anywhere in the box', 260);
  const card = center(new UIView(), stage, 120, 120);
  card.backgroundColor = UIColor.systemIndigoColor;
  card.layer.cornerRadius = 20;
  let offset = new CGPoint(0, 0), scale = 1, pinchStart = 1;
  const move = (to = offset) => {
    offset = to;
    card.transform = CGAffineTransform.scale(scale).concat(CGAffineTransform.translation(to.x, to.y));
  };
  const drag = new UIPanGestureRecognizer();
  drag.addEventListener('changed', (ev) => { if (ev.translation) move(ev.translation); });
  drag.addEventListener('ended', () => UIView.animateWithDuration(0.7, {
    usingSpringWithDamping: 0.5, initialSpringVelocity: 0, animations: () => move(new CGPoint(0, 0)),
  }));
  const pinch = new UIPinchGestureRecognizer();
  pinch.addEventListener('began', () => { pinchStart = scale; });
  pinch.addEventListener('changed', (ev) => {
    scale = Math.min(2.5, Math.max(0.5, pinchStart * ev.scale));
    move();
  });
  pinch.recognizesSimultaneouslyWith = [drag];
  stage.addGestureRecognizer(drag);
  stage.addGestureRecognizer(pinch);

  // 3. Property animation: UIView.animateWithDuration
  const propArea = section(container, '3. Tap to animate the box', 120);
  const box = center(new UIView(), propArea, 56, 56);
  box.backgroundColor = UIColor.systemTealColor;
  box.transform = CGAffineTransform.translation(-100, 0);
  let moved = false;
  const propTap = new UITapGestureRecognizer();
  propTap.addEventListener('ended', async () => {
    moved = !moved;
    const finished = await UIView.animateWithDuration(0.6, {
      options: ['curveEaseInOut', 'beginFromCurrentState'],
      animations() {
        box.transform = moved ? CGAffineTransform.scale(1.6).concat(CGAffineTransform.translation(100, 0))
                              : CGAffineTransform.translation(-100, 0);
        box.alpha = moved ? 0.5 : 1;
        box.backgroundColor = moved ? UIColor.systemPinkColor : UIColor.systemTealColor;
      },
    });
    console.log('property animation ' + (finished ? 'finished' : 'interrupted'));
  });
  propArea.addGestureRecognizer(propTap);

  // 4. Per-frame animation: CADisplayLink ticks once per screen refresh
  const frameArea = section(container, '4. Per-frame loop (tap to stop or start)', 190);
  const fpsText = center(new UILabel(), frameArea, 80, 24);
  fpsText.textAlignment = 'center';
  const dot = center(new UIView(), frameArea, 22, 22);
  dot.backgroundColor = UIColor.systemGreenColor;
  dot.layer.cornerRadius = 11;
  const link = new CADisplayLink();
  let last = 0;
  link.addEventListener('tick', (ev) => {
    if (link.isPaused) return;
    const now = ev.frame.timestamp;
    const angle = now * Math.PI;
    dot.transform = CGAffineTransform.translation(Math.cos(angle) * 70, Math.sin(angle) * 70);
    if (last > 0) fpsText.text = Math.round(1 / (now - last)) + ' fps';
    last = now;
  });
  link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });
  const frameTap = new UITapGestureRecognizer();
  frameTap.addEventListener('ended', () => {
    link.isPaused = !link.isPaused;
    last = 0;
    fpsText.text = link.isPaused ? 'stopped' : '';
  });
  frameArea.addGestureRecognizer(frameTap);

  console.log('touch-animation example ready');
});

// ---- Page layout & helpers ----
/** @param {UIStackView} container @param {string} title @param {number} height */
function section(container, title, height) {
  const heading = new UILabel();
  heading.text = title;
  heading.font = UIFont.preferredFontForTextStyle('headline');
  const area = new UIView();
  area.backgroundColor = UIColor.secondarySystemBackgroundColor;
  area.layer.cornerRadius = 16;
  area.clipsToBounds = true;
  area.heightAnchor.constraintEqualToConstant(height).isActive = true;
  container.addArrangedSubview(heading);
  container.addArrangedSubview(area);
  container.setCustomSpacing(24, { afterView: area });
  return area;
}

/** @template {UIView} T @param {T} child @param {UIView} parent @param {number} width @param {number} height */
function center(child, parent, width, height) {
  child.translatesAutoresizingMaskIntoConstraints = false;
  parent.addSubview(child);
  child.centerXAnchor.constraintEqualToAnchor(parent.centerXAnchor).isActive = true;
  child.centerYAnchor.constraintEqualToAnchor(parent.centerYAnchor).isActive = true;
  child.widthAnchor.constraintEqualToConstant(width).isActive = true;
  child.heightAnchor.constraintEqualToConstant(height).isActive = true;
  return child;
}

/** @param {UIWindowScene} scene */
function layoutPage(scene) {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const scroller = new UIScrollView();
  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 10;
  for (const view of [scroller, column]) view.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(scroller);
  scroller.addSubview(column);

  const content = scroller.contentLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(page.view.topAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(page.view.bottomAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(page.view.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(page.view.trailingAnchor),
    column.topAnchor.constraintEqualToAnchor(content.topAnchor, { constant: 16 }),
    column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor, { constant: -32 }),
    column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor, { constant: 16 }),
    column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor, { constant: -16 }),
    column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor, { constant: -32 }),
  ]);
  return column;
}
