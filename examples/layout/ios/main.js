/// <reference types="@nacrejs/types" />
// Layout on iOS: Auto Layout constraints, UIStackView rows, content-sized bubbles and safeAreaInsets.

application.addEventListener('sceneconnect', (e) => {
  const { container, page, scroller } = layoutPage(e.scene);

  // 1. Fixed size: widthAnchor and heightAnchor constants
  const fixed = Box(UIColor.systemOrangeColor, '96 × 64');
  fixed.widthAnchor.constraintEqualToConstant(96).isActive = true;
  fixed.heightAnchor.constraintEqualToConstant(64).isActive = true;
  const pair = new UIStackView([fixed, Box(UIColor.systemTealColor, 'the rest')]);
  pair.spacing = 12;
  add(container, '1. Fixed size + flexible', '96 × 64 pt; the teal box takes whatever width is left.', pair);

  // 2. Centering: centerX and centerY anchors inside a stage view
  const stage = new UIView();
  stage.backgroundColor = UIColor.secondarySystemBackgroundColor;
  stage.layer.cornerRadius = 12;
  const centered = Box(UIColor.systemBlueColor, 'centered');
  stage.addSubview(centered);
  NSLayoutConstraint.activateConstraints([
    stage.heightAnchor.constraintEqualToConstant(140),
    centered.centerXAnchor.constraintEqualToAnchor(stage.centerXAnchor),
    centered.centerYAnchor.constraintEqualToAnchor(stage.centerYAnchor),
    centered.widthAnchor.constraintEqualToConstant(120),
    centered.heightAnchor.constraintEqualToConstant(72),
  ]);
  add(container, '2. Centering', 'centerXAnchor and centerYAnchor keep it centered at any size.', stage);

  // 3. Equal widths: a horizontal UIStackView with distribution = 'fillEqually'
  const boxes = [UIColor.systemRedColor, UIColor.systemGreenColor, UIColor.systemPurpleColor].map((c, i) => Box(c, String(i + 1)));
  const row = new UIStackView(boxes);
  row.distribution = 'fillEqually';
  row.spacing = 8;
  row.heightAnchor.constraintEqualToConstant(64).isActive = true;
  onTap(row, () => {
    const middle = boxes[1];
    UIView.animateWithDuration(0.3, { animations() { middle.isHidden = !middle.isHidden; row.layoutIfNeeded(); } });
    console.log(middle.isHidden ? 'two boxes share the row' : 'three boxes share the row');
  });
  add(container, '3. Equal widths', "distribution = 'fillEqually'. Tap to hide box 2.", row);

  // 4. Sized by content: constrain only the four edges around a wrapping label
  const short = 'Tap me';
  const long = 'Now I am too long for one line, so I wrap, and everything below moves down.';
  const bubble = new UIView();
  bubble.backgroundColor = UIColor.systemIndigoColor;
  bubble.layer.cornerRadius = 16;
  const bubbleText = Label(short, 17, UIColor.whiteColor);
  bubble.addSubview(bubbleText);
  NSLayoutConstraint.activateConstraints([
    bubbleText.topAnchor.constraintEqualToAnchor(bubble.topAnchor, { constant: 12 }),
    bubbleText.bottomAnchor.constraintEqualToAnchor(bubble.bottomAnchor, { constant: -12 }),
    bubbleText.leadingAnchor.constraintEqualToAnchor(bubble.leadingAnchor, { constant: 16 }),
    bubbleText.trailingAnchor.constraintEqualToAnchor(bubble.trailingAnchor, { constant: -16 }),
  ]);
  onTap(bubble, () => {
    bubbleText.text = bubbleText.text === short ? long : short;
    UIView.animateWithDuration(0.3, { animations() { page.view.layoutIfNeeded(); } });
    console.log(`bubble is now ${Math.round(bubble.frame.width)} × ${Math.round(bubble.frame.height)} pt`);
  });
  add(container, '4. Sized by content', 'No width or height constraints. Tap the bubble.', bubble).alignment = 'leading';

  // 5. Safe area insets: live readout after appear or rotation
  const insetsLabel = Label('', 15, UIColor.labelColor);
  const showInsets = () => {
    const i = page.view.safeAreaInsets;
    const r = (/** @type {number} */ v) => Math.round(v * 10) / 10;
    insetsLabel.text = `top ${r(i.top)}, left ${r(i.left)}, bottom ${r(i.bottom)}, right ${r(i.right)} pt`;
  };
  page.addEventListener('appear', showInsets);
  scroller.addEventListener('adjustedcontentinsetchange', showInsets);
  add(container, '5. Safe area', 'Clear of the status bar, notch and home indicator.', insetsLabel);

  console.log('layout example ready');
});

// ---- Helpers & page layout ----
/** @param {UIView} view @param {() => void} handler */
function onTap(view, handler) {
  const tap = new UITapGestureRecognizer();
  tap.addEventListener('ended', handler);
  view.addGestureRecognizer(tap);
}

/** @param {string} text @param {number} size @param {UIColor} color */
function Label(text, size, color) {
  const label = new UILabel();
  label.text = text;
  label.font = UIFont.systemFontOfSize(size, { weight: size >= 18 ? 'bold' : 'regular' });
  label.textColor = color;
  label.numberOfLines = 0;
  label.translatesAutoresizingMaskIntoConstraints = false;
  return label;
}

/** @param {UIColor} color @param {string} caption */
function Box(color, caption) {
  const box = Label(caption, 14, UIColor.whiteColor);
  box.textAlignment = 'center';
  box.backgroundColor = color;
  box.layer.cornerRadius = 8;
  box.clipsToBounds = true;
  return box;
}

/** @param {UIStackView} container @param {string} title @param {string} note @param {UIView} body */
function add(container, title, note, body) {
  const stack = new UIStackView([Label(title, 18, UIColor.labelColor), Label(note, 14, UIColor.secondaryLabelColor), body]);
  stack.axis = 'vertical';
  stack.spacing = 8;
  container.addArrangedSubview(stack);
  return stack;
}

/** @param {UIWindowScene} scene */
function layoutPage(scene) {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const scroller = new UIScrollView();
  const container = new UIStackView();
  container.axis = 'vertical';
  container.spacing = 28;
  scroller.translatesAutoresizingMaskIntoConstraints = false;
  container.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(scroller);
  scroller.addSubview(container);

  const safe = page.view.safeAreaLayoutGuide;
  const content = scroller.contentLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(page.view.topAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(page.view.bottomAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    container.topAnchor.constraintEqualToAnchor(content.topAnchor, { constant: 16 }),
    container.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor, { constant: -32 }),
    container.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor, { constant: 16 }),
    container.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor, { constant: -16 }),
    container.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor, { constant: -32 }),
  ]);
  return { container, page, scroller };
}
