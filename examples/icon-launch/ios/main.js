/// <reference types="@nacrejs/types" />
// Custom app icon and launch screen on iOS: root-level icon.png, launch.png and launchScreen.

application.addEventListener('sceneconnect', (e) => {
  const { container, page } = layoutPage(e.scene);

  add(container, 'App icon (icon.png)',
    '1024×1024 opaque PNG in the project root. Leave corners square; iOS applies the mask.',
    row('Home screen', 'Swipe home after launch to see the generated AppIcon'));

  add(container, 'Launch image (launch.png)',
    '540×540 transparent PNG at 3× scale (180×180 pt centered on the launch screen).',
    row('Root file', 'launch.png sits next to nacre.config.json, not in assets/'));

  const styleLabel = Label('', 15, 'medium', UIColor.systemBlueColor);
  const updateStyle = () => {
    const dark = page.traitCollection.userInterfaceStyle === 'dark';
    styleLabel.text = dark ? 'Dark appearance -> #101826' : 'Light appearance -> #ffffff';
  };
  updateStyle();
  page.addEventListener('traitchange', updateStyle);
  add(container, 'Launch background (launchScreen)',
    'Switch Light / Dark mode and relaunch to test both launch colors.',
    styleLabel);

  console.log('icon-launch example ready');
});

// ---- Helpers & page layout ----
/** @param {string} text @param {number} size @param {UIFontWeight} weight @param {UIColor} color */
function Label(text, size, weight = 'regular', color = UIColor.labelColor) {
  const label = new UILabel();
  label.text = text;
  label.font = UIFont.systemFontOfSize(size, { weight });
  label.textColor = color;
  label.numberOfLines = 0;
  label.translatesAutoresizingMaskIntoConstraints = false;
  return label;
}

/** @param {string} name @param {string} detail */
function row(name, detail) {
  const stack = new UIStackView([Label(name, 14, 'semibold'), Label(detail, 14, 'regular', UIColor.secondaryLabelColor)]);
  stack.axis = 'vertical';
  stack.spacing = 2;
  return stack;
}

/** @param {UIStackView} container @param {string} title @param {string} hint @param {...UIView} views */
function add(container, title, hint, ...views) {
  const heading = Label(title, 17, 'semibold');
  const caption = Label(hint, 13, 'regular', UIColor.secondaryLabelColor);
  const card = new UIStackView([caption, ...views]);
  card.axis = 'vertical';
  card.spacing = 8;
  card.backgroundColor = UIColor.secondarySystemGroupedBackgroundColor;
  card.layer.cornerRadius = 12;
  card.isLayoutMarginsRelativeArrangement = true;
  card.directionalLayoutMargins = { top: 12, leading: 14, bottom: 12, trailing: 14 };
  const group = new UIStackView([heading, card]);
  group.axis = 'vertical';
  group.spacing = 6;
  container.addArrangedSubview(group);
}

/** @param {UIWindowScene} scene */
function layoutPage(scene) {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemGroupedBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const scroller = new UIScrollView();
  scroller.translatesAutoresizingMaskIntoConstraints = false;
  const container = new UIStackView();
  container.axis = 'vertical';
  container.spacing = 16;
  container.isLayoutMarginsRelativeArrangement = true;
  container.directionalLayoutMargins = { top: 16, leading: 16, bottom: 24, trailing: 16 };
  container.translatesAutoresizingMaskIntoConstraints = false;

  page.view.addSubview(scroller);
  scroller.addSubview(container);
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(safe.topAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    container.topAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.topAnchor),
    container.bottomAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.bottomAnchor),
    container.leadingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.leadingAnchor),
    container.trailingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.trailingAnchor),
    container.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor),
  ]);
  return { container, page };
}
