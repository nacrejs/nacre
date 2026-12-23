/// <reference types="@nacrejs/types" />
// Images on iOS: start simple with UIImageView, add styling, fetch and GIF, then wrap them as Image().

application.addEventListener('sceneconnect', (e) => {
  const container = layoutPage(e.scene);

  // 1. Simplest: show a bundled image from assets/
  const local = new UIImageView();
  local.image = UIImage.imageNamed('JS/assets/photo');
  local.contentMode = 'scaleAspectFit';
  local.heightAnchor.constraintEqualToConstant(160).isActive = true;
  add(container, '1. Local image', local);

  // 2. Crop, rounded corners and border (layer properties)
  const card = new UIImageView();
  card.image = local.image;
  card.contentMode = 'scaleAspectFill';
  card.clipsToBounds = true;
  card.layer.cornerRadius = 16;
  card.layer.borderWidth = 2;
  card.layer.borderColor = UIColor.systemBlueColor;
  card.heightAnchor.constraintEqualToConstant(140).isActive = true;
  add(container, '2. Crop, corners & border', card);

  // 3. Network image: fetch -> Blob -> UIImage decoded off the main thread
  const remote = new UIImageView();
  remote.contentMode = 'scaleAspectFill';
  remote.clipsToBounds = true;
  remote.backgroundColor = UIColor.secondarySystemBackgroundColor;
  remote.heightAnchor.constraintEqualToConstant(160).isActive = true;
  fetch('https://picsum.photos/id/1015/600/400')
    .then((res) => res.blob())
    .then((blob) => UIImage.imageWithData(blob)?.prepareForDisplay())
    .then((img) => { if (img) remote.image = img; });
  add(container, '3. Network image', remote);

  // 4. Animated GIF (UIImageView plays all frames automatically)
  const gif = new UIImageView();
  gif.image = UIImage.imageNamed('JS/assets/spinner.gif');
  gif.contentMode = 'center';
  add(container, '4. Animated GIF', gif);

  // 5. Wrap the steps above into one tiny declarative helper
  add(container, '5. Wrapped as Image({ source })',
    Image({ source: 'https://picsum.photos/id/1015/600/400', height: 140, radius: 16 }));

  console.log('image example ready');
});

/** Small wrapper built on the primitives above.
 * @param {{ source: string, height?: number, mode?: UIViewContentMode, radius?: number }} options */
function Image({ source, height = 160, mode = 'scaleAspectFill', radius = 0 }) {
  const view = new UIImageView();
  view.contentMode = mode;
  view.clipsToBounds = true;
  view.layer.cornerRadius = radius;
  view.heightAnchor.constraintEqualToConstant(height).isActive = true;

  if (source.startsWith('http://') || source.startsWith('https://')) {
    view.backgroundColor = UIColor.secondarySystemBackgroundColor;
    fetch(source)
      .then((res) => res.blob())
      .then((blob) => UIImage.imageWithData(blob)?.prepareForDisplay())
      .then((img) => { if (img) view.image = img; });
  } else {
    view.image = UIImage.imageNamed(source);
  }
  return view;
}

// ---- Page layout ----
/** @param {UIStackView} container @param {string} title @param {UIView} view */
function add(container, title, view) {
  const heading = new UILabel();
  heading.text = title;
  heading.font = UIFont.systemFontOfSize(16, { weight: 'semibold' });
  const stack = new UIStackView([heading, view]);
  stack.axis = 'vertical';
  stack.spacing = 8;
  container.addArrangedSubview(stack);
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
  column.spacing = 24;
  scroller.translatesAutoresizingMaskIntoConstraints = false;
  column.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(scroller);
  scroller.addSubview(column);

  const safe = page.view.safeAreaLayoutGuide;
  const content = scroller.contentLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(safe.topAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    column.topAnchor.constraintEqualToAnchor(content.topAnchor, { constant: 16 }),
    column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor, { constant: -32 }),
    column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor, { constant: 20 }),
    column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor, { constant: -20 }),
    column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor, { constant: -40 }),
  ]);
  return column;
}
