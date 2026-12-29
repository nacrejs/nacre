// Typed Android View helpers over Nacre's global classes.

const BOLD = Typeface.create(null, { weight: 600 });

export function dp(activity: Activity, value: number): number {
  return Math.round(value * activity.density);
}

export function rounded(color: number, radius: number): GradientDrawable {
  const shape = new GradientDrawable();
  shape.setColor(color);
  shape.setCornerRadius(radius);
  return shape;
}

export function Label(
  activity: Activity,
  text: string,
  size = 16,
  bold = false,
  color = 0xff1b1f2a,
): TextView {
  const view = new TextView(activity);
  view.text = text;
  view.textSize = dp(activity, size);
  if (bold) view.typeface = BOLD;
  view.setTextColor(color);
  return view;
}

export function ActionButton(
  activity: Activity,
  title: string,
  onClick: () => void,
  color = 0xff2f6fed,
  textColor = Color.WHITE,
): TextView {
  const button = Label(activity, title, 15, true, textColor);
  const pressed = new ColorDrawable(0x33000000);
  button.background = rounded(color, dp(activity, 8));
  button.gravity = Gravity.CENTER;
  const h = dp(activity, 12);
  const v = dp(activity, 10);
  button.setPadding(h, v, h, v);
  button.addEventListener('touchstart', () => { button.foreground = pressed; });
  button.addEventListener('touchend', () => { button.foreground = null; });
  button.addEventListener('touchcancel', () => { button.foreground = null; });
  button.addEventListener('click', onClick);
  return button;
}

export function TextInput(
  activity: Activity,
  hint: string,
  imeOptions: number,
  onSubmit: (value: string) => void,
): EditText {
  const field = new EditText(activity);
  field.hint = hint;
  field.setSingleLine(true);
  field.imeOptions = imeOptions;
  field.textSize = dp(activity, 16);
  field.background = rounded(0xfff2f3f5, dp(activity, 8));
  const h = dp(activity, 12);
  const v = dp(activity, 10);
  field.setPadding(h, v, h, v);
  field.addEventListener('editoraction', (ev) => {
    ev.preventDefault();
    const trimmed = field.text.trim();
    if (trimmed !== '') onSubmit(trimmed);
    field.text = '';
    field.clearFocus();
    activity.hideSoftInput(field);
  });
  return field;
}

export function Section(
  activity: Activity,
  container: LinearLayout,
  title: string,
  ...items: { view: View; layoutParams?: LinearLayoutParams }[]
): void {
  const heading = Label(activity, title, 14, true, 0xff6b7280);
  const headingLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  headingLp.bottomMargin = dp(activity, 6);
  container.addView(heading, headingLp);

  const card = new LinearLayout(activity);
  card.orientation = 'vertical';
  card.background = rounded(Color.WHITE, dp(activity, 12));
  const h = dp(activity, 14);
  const v = dp(activity, 12);
  card.setPadding(h, v, h, v);
  items.forEach(({ view, layoutParams }, index) => {
    const lp = layoutParams ?? new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
    if (index > 0 && lp.topMargin === 0) lp.topMargin = dp(activity, 10);
    card.addView(view, lp);
  });
  const cardLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  cardLp.bottomMargin = dp(activity, 16);
  container.addView(card, cardLp);
}

export function layoutPage(activity: Activity): LinearLayout {
  const scroller = new ScrollView(activity);
  scroller.background = new ColorDrawable(0xfff2f2f7);
  const container = new LinearLayout(activity);
  container.orientation = 'vertical';
  scroller.addView(container, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(scroller);

  const applyInsets = (wi: WindowInsets) => {
    const bars = wi.getInsets(WindowInsetsType.systemBars());
    const cutout = wi.getInsets(WindowInsetsType.displayCutout());
    const ime = wi.getInsets(WindowInsetsType.ime());
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right) + dp(activity, 16);
    container.setPadding(
      side,
      Math.max(bars.top, cutout.top) + dp(activity, 16),
      side,
      Math.max(bars.bottom, ime.bottom) + dp(activity, 24),
    );
  };
  scroller.addEventListener('insetschange', (ev) => applyInsets(ev.insets));
  if (scroller.rootWindowInsets) applyInsets(scroller.rootWindowInsets);
  scroller.requestApplyInsets();
  return container;
}
