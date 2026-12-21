/// <reference types="@nacrejs/types" />
//
// Your Nacre app. This one file builds the whole UI: a window, a page, a title and a button that
// counts taps. npm start (nacre run) copies it into the app and runs it in the iOS simulator, with
// console.log output in the terminal; edit it and run again.
//
// To use npm packages or TypeScript, bundle them into one file (esbuild with --format=iife) and set
// "entry" in nacre.config.json to that file.

// A scene connects when the app has a place to show its window. An iPhone app has one
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const title = new UILabel();
  title.text = 'Hello, Nacre';
  title.font = UIFont.systemFontOfSize(28, { weight: 'semibold' });
  title.textColor = UIColor.labelColor;
  title.textAlignment = 'center';
  title.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(title);

  const button = UIButton.buttonWithType('system');
  button.setTitle('Tap me', { forState: ['normal'] });
  button.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(button);

  let taps = 0;
  button.addEventListener('click', () => {
    taps++;
    title.text = taps === 1 ? 'Tapped once' : 'Tapped ' + taps + ' times';
    console.log('tapped ' + taps);
  });

  // Auto Layout: the title in the middle of the safe area, the button under it
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    title.centerXAnchor.constraintEqualToAnchor(safe.centerXAnchor),
    title.centerYAnchor.constraintEqualToAnchor(safe.centerYAnchor),
    button.topAnchor.constraintEqualToAnchor(title.bottomAnchor, { constant: 24 }),
    button.centerXAnchor.constraintEqualToAnchor(safe.centerXAnchor),
  ]);

  console.log('Hello from Nacre');
});
