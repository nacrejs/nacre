// Typed UIKit helpers over Nacre's global classes.

export function Label(text: string, size = 16, weight: UIFontWeight = 'regular', color: UIColor = UIColor.labelColor): UILabel {
  const label = new UILabel();
  label.text = text;
  label.font = UIFont.systemFontOfSize(size, { weight });
  label.textColor = color;
  label.numberOfLines = 0;
  label.translatesAutoresizingMaskIntoConstraints = false;
  return label;
}

export function ActionButton(title: string, onClick: () => void, destructive = false): UIButton {
  const button = UIButton.buttonWithType('system');
  button.setTitle(title, { forState: ['normal'] });
  button.tintColor = destructive ? UIColor.systemRedColor : UIColor.systemBlueColor;
  button.translatesAutoresizingMaskIntoConstraints = false;
  button.addEventListener('click', onClick);
  return button;
}

export function TextInput(placeholder: string, returnKey: UIReturnKeyType, onSubmit: (value: string) => void): UITextField {
  const field = new UITextField();
  field.placeholder = placeholder;
  field.borderStyle = 'roundedRect';
  field.returnKeyType = returnKey;
  field.translatesAutoresizingMaskIntoConstraints = false;
  field.addEventListener('return', () => {
    const trimmed = field.text.trim();
    if (trimmed !== '') onSubmit(trimmed);
    field.text = '';
    field.resignFirstResponder();
  });
  return field;
}

export function Section(container: UIStackView, title: string, ...views: UIView[]): void {
  const heading = Label(title, 14, 'semibold', UIColor.secondaryLabelColor);
  const card = new UIStackView(views);
  card.axis = 'vertical';
  card.spacing = 10;
  card.backgroundColor = UIColor.secondarySystemGroupedBackgroundColor;
  card.layer.cornerRadius = 12;
  card.isLayoutMarginsRelativeArrangement = true;
  card.directionalLayoutMargins = { top: 12, leading: 14, bottom: 12, trailing: 14 };
  const group = new UIStackView([heading, card]);
  group.axis = 'vertical';
  group.spacing = 6;
  container.addArrangedSubview(group);
}

export function layoutPage(scene: UIWindowScene): { win: UIWindow; container: UIStackView } {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemGroupedBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const scroller = new UIScrollView();
  scroller.keyboardDismissMode = 'interactive';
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
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(page.view.keyboardLayoutGuide.topAnchor),
    container.topAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.topAnchor),
    container.leadingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.leadingAnchor),
    container.trailingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.trailingAnchor),
    container.bottomAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.bottomAnchor),
    container.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor),
  ]);
  return { win, container };
}
