/// <reference types="@nacrejs/types" />
// Text input on iOS: start with a plain UITextField, add Return handling, beforeinput filtering,
// multi-line input with keyboard avoidance, then wrap repeated setup in Field().

application.addEventListener('sceneconnect', (e) => {
  const container = layoutPage(e.scene);

  // 1. Simplest: a single-line text field
  const name = new UITextField();
  name.placeholder = 'Your name';
  name.borderStyle = 'roundedRect';
  name.returnKeyType = 'next';
  add(container, '1. Single line', name);

  // 2. Keyboard type & Return key submit
  const email = new UITextField();
  email.placeholder = 'you@example.com';
  email.borderStyle = 'roundedRect';
  email.keyboardType = 'emailAddress';
  email.autocapitalizationType = 'none';
  email.returnKeyType = 'done';
  name.addEventListener('return', () => email.becomeFirstResponder());
  email.addEventListener('return', () => {
    email.resignFirstResponder();
    console.log(`submitted: ${name.text}, ${email.text}`);
  });
  add(container, '2. Return key: Done', email);

  // 3. Filter input with beforeinput + preventDefault()
  const code = new UITextField();
  code.placeholder = '6-digit code';
  code.borderStyle = 'roundedRect';
  code.keyboardType = 'numbersAndPunctuation';
  const codeHint = caption('0 / 6 digits');
  code.addEventListener('beforeinput', (ev) => {
    const { range, replacementString: data } = ev;
    const next = code.text.slice(0, range.location) + data + code.text.slice(range.location + range.length);
    const problem = /[^0-9]/.test(data) ? `"${data}" is not a digit` : next.length > 6 ? 'At most 6 digits' : null;
    if (problem === null) return;
    ev.preventDefault();
    codeHint.text = problem;
    codeHint.textColor = UIColor.systemRedColor;
  });
  code.addEventListener('input', () => {
    codeHint.text = `${code.text.length} / 6 digits`;
    codeHint.textColor = UIColor.secondaryLabelColor;
  });
  add(container, '3. Digits only (beforeinput)', code, codeHint);

  // 4. Multi-line input (UITextView)
  const notes = new UITextView();
  notes.font = UIFont.systemFontOfSize(17);
  notes.backgroundColor = UIColor.secondarySystemGroupedBackgroundColor;
  notes.layer.cornerRadius = 8;
  notes.heightAnchor.constraintEqualToConstant(110).isActive = true;
  add(container, '4. Multi-line (UITextView)', notes);

  // 5. Wrap repeated setup into a tiny declarative helper
  add(container, '5. Wrapped as Field({ placeholder })',
    Field({ placeholder: 'Search...', returnKey: 'search', onSubmit: (text) => console.log('search: ' + text) }));

  console.log('input example ready');
});

/** Small wrapper built on UITextField.
 * @param {{ placeholder?: string, returnKey?: UIReturnKeyType, onSubmit?: (value: string) => void }} [options] */
function Field({ placeholder = '', returnKey = 'done', onSubmit } = {}) {
  const field = new UITextField();
  field.placeholder = placeholder;
  field.borderStyle = 'roundedRect';
  field.returnKeyType = returnKey;
  field.addEventListener('return', () => {
    field.resignFirstResponder();
    onSubmit?.(field.text);
  });
  return field;
}

// ---- Page layout (scrolls clear of the keyboard, with a Hide keyboard bar) ----
/** @param {UIStackView} container @param {string} title @param {...UIView} views */
function add(container, title, ...views) {
  const heading = new UILabel();
  heading.text = title;
  heading.font = UIFont.systemFontOfSize(17, { weight: 'semibold' });
  const stack = new UIStackView([heading, ...views]);
  stack.axis = 'vertical';
  stack.spacing = 8;
  container.addArrangedSubview(stack);
}

/** @param {string} text */
function caption(text) {
  const label = new UILabel();
  label.text = text;
  label.font = UIFont.systemFontOfSize(13);
  label.textColor = UIColor.secondaryLabelColor;
  return label;
}

/** @param {UIWindowScene} scene */
function layoutPage(scene) {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  const root = page.view;
  root.backgroundColor = UIColor.systemGroupedBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const scroller = new UIScrollView();
  scroller.keyboardDismissMode = 'interactive';
  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 22;
  scroller.addSubview(column);

  const bar = UIButton.buttonWithType('system');
  bar.setTitle('Hide keyboard', { forState: ['normal'] });
  bar.backgroundColor = UIColor.secondarySystemGroupedBackgroundColor;
  bar.layer.cornerRadius = 12;
  bar.addEventListener('click', () => root.endEditing(true));

  for (const v of [scroller, column, bar]) v.translatesAutoresizingMaskIntoConstraints = false;
  root.addSubview(scroller);
  root.addSubview(bar);
  const safe = root.safeAreaLayoutGuide;
  const content = scroller.contentLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(root.topAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(bar.topAnchor, { constant: -8 }),
    column.topAnchor.constraintEqualToAnchor(content.topAnchor, { constant: 20 }),
    column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor, { constant: -24 }),
    column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor, { constant: 20 }),
    column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor, { constant: -20 }),
    column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor, { constant: -40 }),
    bar.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 12 }),
    bar.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -12 }),
    bar.heightAnchor.constraintEqualToConstant(48),
    bar.bottomAnchor.constraintEqualToAnchor(root.keyboardLayoutGuide.topAnchor, { constant: -8 }),
  ]);

  scene.screen.addEventListener('keyboardshow', () => {
    const active = findFirstResponder(column);
    if (active === null) return;
    let box = active;
    while (box.superview !== null && box.superview !== column) box = box.superview;
    root.layoutIfNeeded();
    scroller.scrollRectToVisible(box.convertRect(box.bounds, { toView: scroller }), { animated: true });
  });
  return column;
}

/** @param {UIView} view @returns {UIView | null} */
function findFirstResponder(view) {
  if ((view instanceof UITextField || view instanceof UITextView) && view.isFirstResponder) return view;
  for (const child of view.subviews) {
    const found = findFirstResponder(child);
    if (found !== null) return found;
  }
  return null;
}
