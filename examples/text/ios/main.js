/// <reference types="@nacrejs/types" />
// Text on iOS: start with a plain UILabel, add fonts/truncation/shadows/attributed text, then wrap as Text().

const PARAGRAPH = 'There is no DOM and no CSS here. A UILabel measures its own text, wraps it to the width its ' +
  'constraints give it and stops after numberOfLines lines, ending the last one with an ellipsis. Set ' +
  'numberOfLines to 0 and the label grows to show every line, pushing the sections below it down the page.';

application.addEventListener('sceneconnect', (e) => {
  const container = layoutPage(e.scene);

  // 1. Simplest: a plain label
  const hello = new UILabel();
  hello.text = 'Hello, Nacre';
  hello.font = UIFont.systemFontOfSize(24, { weight: 'bold' });
  hello.textColor = UIColor.labelColor;
  add(container, '1. Simple label', hello);

  // 2. Sizes, weights and built-in font families
  /** @type {[number, UIFontWeight][]} */
  const weights = [[14, 'regular'], [18, 'semibold'], [24, 'bold'], [30, 'black']];
  const samples = weights.map(([size, weight]) => Text(`${size} pt ${weight}`, { size, weight }));
  for (const name of ['Georgia', 'AmericanTypewriter']) {
    const font = UIFont.fontWithName(name, { size: 18 });
    if (font) samples.push(Text(`${font.familyName}: The quick brown fox`, { font }));
  }
  add(container, '2. Sizes, weights & font families', ...samples);

  // 3. Multi-line truncation (tap to expand) & ellipsis placement
  const paragraph = Text(PARAGRAPH, { size: 16, lines: 3 });
  const hint = Text('Tap the paragraph to expand', { size: 13, color: UIColor.systemBlueColor });
  let expanded = false;
  const toggle = () => {
    expanded = !expanded;
    paragraph.numberOfLines = expanded ? 0 : 3;
    hint.text = expanded ? 'Tap to collapse' : 'Tap the paragraph to expand';
    console.log(expanded ? 'paragraph expanded' : 'paragraph collapsed');
  };
  onTap(paragraph, toggle);
  onTap(hint, toggle);
  /** @type {NSLineBreakMode[]} */
  const modes = ['byTruncatingHead', 'byTruncatingMiddle', 'byTruncatingTail'];
  const clipped = modes.map((mode) => {
    const line = Text('START of a sentence too long for one line, and then its END', { size: 15 });
    line.lineBreakMode = mode;
    return line;
  });
  add(container, '3. Truncation & lineBreakMode', paragraph, hint, ...clipped);

  // 4. Shadows, line spacing and attributed strings (multiple styles + inline SF Symbol)
  const heavy = UIFont.systemFontOfSize(26, { weight: 'heavy' });
  const crisp = Text('Crisp shadow', { font: heavy, color: UIColor.systemOrangeColor });
  crisp.shadowColor = UIColor.systemBrownColor;
  crisp.shadowOffset = new CGSize(2, 2);

  const soft = new NSShadow();
  soft.shadowColor = UIColor.colorWithRed(0, { green: 0, blue: 0, alpha: 0.45 });
  soft.shadowOffset = new CGSize(0, 3);
  soft.shadowBlurRadius = 4;
  const blurred = Text('', { font: heavy });
  blurred.attributedText = new NSAttributedString('Soft shadow', { font: heavy, foregroundColor: UIColor.labelColor, shadow: soft });

  const body = UIFont.systemFontOfSize(16);
  const style = new NSMutableParagraphStyle();
  style.lineSpacing = 10;
  const spaced = Text('', { lines: 0 });
  spaced.attributedText = new NSAttributedString('Line spacing 10 pt.\nThe second line sits lower.', {
    font: body, foregroundColor: UIColor.labelColor, paragraphStyle: style,
  });

  const source = 'Bold, italic, purple, underlined words in one label.';
  const rich = new NSMutableAttributedString(source, { font: body, foregroundColor: UIColor.labelColor });
  /** @param {string} word @param {NSAttributedStringAttributesInit} attrs */
  const mark = (word, attrs) => rich.addAttributes(attrs, { range: new NSRange(source.indexOf(word), word.length) });
  mark('Bold', { font: UIFont.boldSystemFontOfSize(16) });
  mark('italic', { font: UIFont.italicSystemFontOfSize(16) });
  mark('purple', { foregroundColor: UIColor.systemPurpleColor });
  mark('underlined', { underlineStyle: ['single'] });
  const richLabel = Text('', { lines: 0 });
  richLabel.attributedText = rich;

  const star = UIImage.systemImageNamed('star.fill');
  const iconViews = [];
  if (star) {
    const attachment = NSTextAttachment.textAttachmentWithImage(star);
    attachment.bounds = new CGRect(0, -3, 18, 18);
    const rating = new NSMutableAttributedString('Rated ', { font: body, foregroundColor: UIColor.labelColor });
    rating.appendAttributedString(NSAttributedString.attributedStringWithAttachment(attachment));
    rating.appendAttributedString(new NSAttributedString(' 4.8 by readers', { font: body, foregroundColor: UIColor.labelColor }));
    const ratingLabel = Text('');
    ratingLabel.attributedText = rating;
    iconViews.push(ratingLabel);
  }
  add(container, '4. Shadow, spacing & attributed strings', crisp, blurred, spaced, richLabel, ...iconViews);

  // 5. Put repeated UILabel configuration behind one small Text() helper
  add(container, '5. Wrapped as Text({ size, weight, color })',
    Text('One declarative call builds any label above.', { size: 16, weight: 'semibold', color: UIColor.systemTealColor, lines: 0 }));

  console.log('text example ready');
});

/** Small wrapper built on UILabel.
 * @param {string} value
 * @param {{ size?: number, weight?: UIFontWeight, color?: UIColor, lines?: number, font?: UIFont }} [options] */
function Text(value, { size = 16, weight = 'regular', color = UIColor.labelColor, lines = 1, font } = {}) {
  const label = new UILabel();
  label.text = value;
  label.font = font ?? UIFont.systemFontOfSize(size, { weight });
  label.textColor = color;
  label.numberOfLines = lines;
  return label;
}

// ---- Page layout ----
/** @param {UIView} view @param {() => void} handler */
function onTap(view, handler) {
  view.isUserInteractionEnabled = true;
  const tap = new UITapGestureRecognizer();
  tap.addEventListener('ended', handler);
  view.addGestureRecognizer(tap);
}

/** @param {UIStackView} container @param {string} title @param {...UIView} views */
function add(container, title, ...views) {
  const heading = Text(title.toUpperCase(), { size: 13, weight: 'semibold', color: UIColor.secondaryLabelColor });
  const stack = new UIStackView([heading, ...views]);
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
