/// <reference types="@nacrejs/types" />
// The entry: build the window and a scrolling root stack, then let React render <App /> into it.
// Bundled into dist/main.js by `npm run build`; see ../README.md for the bundling parameters.
import { App } from './App.jsx';
import { render, unmount } from './reconciler.js';

/** Each scene's root stack, to unmount it when the scene goes away @type {WeakMap<UIWindowScene, UIStackView>} */
const roots = new WeakMap();

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemGroupedBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  // The page scrolls, so nothing is cut off on a small phone. React renders into `root`, a vertical
  // stack: each top-level element becomes one of its arranged subviews
  const scroller = new UIScrollView();
  scroller.keyboardDismissMode = 'interactive';
  const root = new UIStackView();
  root.axis = 'vertical';
  root.spacing = 16;
  root.isLayoutMarginsRelativeArrangement = true;
  root.directionalLayoutMargins = { top: 16, leading: 16, bottom: 24, trailing: 16 };
  scroller.translatesAutoresizingMaskIntoConstraints = false;
  root.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(scroller);
  scroller.addSubview(root);

  // The scroll view fills the safe area and stops at the keyboard; the stack is the scrolled content,
  // as wide as the scroll view
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(safe.topAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(page.view.keyboardLayoutGuide.topAnchor),
    root.topAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.topAnchor),
    root.leadingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.leadingAnchor),
    root.trailingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.trailingAnchor),
    root.bottomAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.bottomAnchor),
    root.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor),
  ]);

  render(<App />, root);
  roots.set(e.scene, root);
  console.log('react example ready');
});

// The scene is gone: unmount, so effects clean up (the ticker clears its timer)
application.addEventListener('scenedisconnect', (e) => {
  const root = roots.get(e.scene);
  if (root) unmount(root);
});
