// Layout of the acceptance UI: a vertically scrolling "waterfall", one section per step.
//
// Each step used to place its things directly on the root view, each with its own fixed
// coordinates, and a dozen or so pieces piled on top of each other; the coordinates were written
// for the iPhone Air's width, so on a narrower device the right side was cut off. Now each step
// asks here for a section (one line of heading + a fixed-height content area); sections are laid
// out top to bottom and scroll when they do not fit.
//
// The content area plays the same role in the layout as the root view did: it spans the safe area
// horizontally, and steps place things in it as before, with "16 on each side" constraints or fixed
// frames. So after moving in, the width-dependent assertions (card width = safe area width - 32)
// did not need a single number changed.

/**
 * @typedef {object} Waterfall
 * @property {(title: string, height: number) => UIView} section Opens a new section and returns its
 *   content area. Sections are laid out top to bottom in call order
 * @property {UIStackView} column the vertical stack view that holds all sections
 * @property {(view: UIView) => void} dock Attaches the waterfall's bottom edge above view. The text
 *   field card sticks to the keyboard and stays out of the waterfall
 */

/**
 * @param {UIViewController} vc
 * @returns {Waterfall}
 */
export function createWaterfall(vc) {
  const page = vc.view;
  const safe = page.safeAreaLayoutGuide;

  // The scroll view stays entirely inside the safe area. That way each section's safe area equals
  // its own bounds, and steps use host.safeAreaLayoutGuide as the boundary without the notch
  // getting mixed in
  const scroller = new UIScrollView();
  scroller.translatesAutoresizingMaskIntoConstraints = false;
  page.addSubview(scroller);

  const column = new UIStackView();
  column.translatesAutoresizingMaskIntoConstraints = false;
  column.axis = 'vertical';
  column.spacing = 28;
  // Top and bottom margins use content insets, with no extra wrapping view
  column.isLayoutMarginsRelativeArrangement = true;
  column.directionalLayoutMargins = { top: 12, leading: 0, bottom: 32, trailing: 0 };
  scroller.addSubview(column);

  const content = scroller.contentLayoutGuide;
  const frame = scroller.frameLayoutGuide;
  let bottom = scroller.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor);
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(safe.topAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    bottom,
    // Height is decided by the content itself; width is pinned, no horizontal scrolling
    column.topAnchor.constraintEqualToAnchor(content.topAnchor),
    column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor),
    column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor),
    column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor),
    column.widthAnchor.constraintEqualToAnchor(frame.widthAnchor),
  ]);

  /**
   * @param {string} title
   * @param {number} height height of the content area, in points
   */
  function section(title, height) {
    const label = new UILabel();
    label.text = title;
    label.font = UIFont.systemFontOfSize(13, { weight: 'semibold' });
    label.textColor = UIColor.secondaryLabelColor;
    // The heading is indented 16 on each side, aligned with the margins the steps leave in their
    // content areas
    const header = new UIStackView([label]);
    header.isLayoutMarginsRelativeArrangement = true;
    header.directionalLayoutMargins = { top: 0, leading: 16, bottom: 0, trailing: 16 };

    const host = new UIView();
    host.heightAnchor.constraintEqualToConstant(height).isActive = true;

    const block = new UIStackView([header, host]);
    block.axis = 'vertical';
    block.spacing = 8;
    column.addArrangedSubview(block);
    return host;
  }

  /** @param {UIView} view */
  function dock(view) {
    bottom.isActive = false;
    bottom = scroller.bottomAnchor.constraintEqualToAnchor(view.topAnchor, { constant: -8 });
    bottom.isActive = true;
  }

  return { section, column, dock };
}
