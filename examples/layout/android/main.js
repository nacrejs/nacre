/// <reference types="@nacrejs/types/android" />
// Layout on Android: FrameLayout gravity, ConstraintLayout, LinearLayout weights, WRAP_CONTENT, and WindowInsets.

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} dp */
  const px = (dp) => Math.round(dp * activity.density);
  const { column, scroller } = layoutPage(activity, px);

  // 1. Centering: in a FrameLayout each child places itself with FrameLayoutParams gravity
  const stage = new FrameLayout(activity);
  stage.background = rounded(Color.parseColor('#e4e7f0'), px(12));
  const centered = Box(activity, px, Color.parseColor('#3b82f6'), 'centered');
  stage.addView(centered, new FrameLayoutParams(px(120), px(72), Gravity.CENTER));
  add(activity, px, column, '1. Centering', 'FrameLayout + FrameLayoutParams gravity stays centered at any size.',
      stage, new LinearLayoutParams(LayoutParams.MATCH_PARENT, px(140)));

  // 2. Fixed size + flexible: ConstraintLayout stretches a child between two edges
  const pair = new ConstraintLayout(activity);
  const fixed = Box(activity, px, Color.parseColor('#f59e0b'), '96 × 64');
  fixed.id = View.generateViewId();
  const fixedLp = new ConstraintLayoutParams(px(96), px(64));
  fixedLp.startToStart = ConstraintLayoutParams.PARENT_ID;
  fixedLp.topToTop = ConstraintLayoutParams.PARENT_ID;
  pair.addView(fixed, fixedLp);

  const rest = Box(activity, px, Color.parseColor('#14b8a6'), 'the rest');
  const restLp = new ConstraintLayoutParams(ConstraintLayoutParams.MATCH_CONSTRAINT, px(64));
  restLp.leftMargin = px(12);
  restLp.startToEnd = fixed.id;
  restLp.endToEnd = ConstraintLayoutParams.PARENT_ID;
  restLp.topToTop = ConstraintLayoutParams.PARENT_ID;
  restLp.validate();
  rest.addEventListener('layout', () => {
    if (rest.width <= 0) return;
    const next = `the rest: ${Math.round(rest.width / activity.density)} dp`;
    if (rest.text !== next) rest.text = next;
  });
  pair.addView(rest, restLp);
  add(activity, px, column, '2. Fixed size + MATCH_CONSTRAINT',
      '96 × 64 dp next to MATCH_CONSTRAINT in ConstraintLayout.', pair);

  // 3. Equal widths: LinearLayout shares remaining width by weight
  const row = new LinearLayout(activity);
  row.orientation = 'horizontal';
  ['#ef4444', '#22c55e', '#a855f7'].forEach((hex, i) => {
    const box = Box(activity, px, Color.parseColor(hex), 'weight 1');
    const boxLp = new LinearLayoutParams(0, LayoutParams.MATCH_PARENT, 1);
    if (i > 0) boxLp.leftMargin = px(8);
    box.addEventListener('click', () => {
      const lp = /** @type {LinearLayoutParams} */ (box.layoutParams);
      lp.weight = lp.weight === 1 ? 2 : 1;
      box.layoutParams = lp;
      box.text = `weight ${lp.weight}`;
      console.log(`box ${i + 1} now has weight ${lp.weight}`);
    });
    row.addView(box, boxLp);
  });
  add(activity, px, column, '3. Equal widths (weight)',
      'Tap any box to toggle its weight between 1 and 2.', row,
      new LinearLayoutParams(LayoutParams.MATCH_PARENT, px(64)));

  // 4. Sized by content: WRAP_CONTENT lets text + padding decide the box size
  const short = 'Tap me';
  const long = 'Now I am too long for one line, so I wrap, and everything below moves down.';
  const bubble = Label(activity, px, short, 17, Color.WHITE);
  bubble.background = rounded(Color.parseColor('#6366f1'), px(16));
  bubble.setPadding(px(16), px(12), px(16), px(12));
  bubble.addEventListener('click', () => {
    bubble.text = bubble.text === short ? long : short;
  });
  add(activity, px, column, '4. Sized by content',
      'width and height set to WRAP_CONTENT. Tap the bubble.', bubble,
      new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));

  // 5. Window insets: read system bars, cutout, and IME heights whenever insets change
  const insetsText = Label(activity, px, 'Waiting for window insets...', 13, Color.parseColor('#1b1f2a'));
  insetsText.typeface = Typeface.MONOSPACE;
  insetsText.background = rounded(Color.parseColor('#fff8e1'), px(12));
  insetsText.setPadding(px(12), px(12), px(12), px(12));
  add(activity, px, column, '5. Window insets',
      'WindowInsets.getInsets() on every insetschange (dp).', insetsText);

  const safeMask = WindowInsetsType.systemBars() | WindowInsetsType.displayCutout();
  scroller.addEventListener('insetschange', (ev) => {
    const safe = ev.insets.getInsets(safeMask);
    column.setPadding(
      safe.left + px(20),
      safe.top + px(16),
      safe.right + px(20),
      safe.bottom + px(32),
    );
    const c = activity.configuration;
    const d = activity.density;
    /** @param {number} v */
    const r = (v) => Math.round((v / d) * 10) / 10;
    const lines = INSET_KINDS.map(([name, mask]) => {
      const i = ev.insets.getInsets(mask);
      return name.padEnd(16) + [i.left, i.top, i.right, i.bottom].map(r).join(' / ');
    });
    insetsText.text = `window ${c.screenWidthDp ?? '?'} × ${c.screenHeightDp ?? '?'} dp\n` + lines.join('\n');
  });
  scroller.requestApplyInsets();

  console.log('layout example ready');
});

// ---- Helpers & page layout ----
const INSET_KINDS = /** @type {const} */ ([
  ['systemBars', WindowInsetsType.systemBars()],
  ['statusBars', WindowInsetsType.statusBars()],
  ['navigationBars', WindowInsetsType.navigationBars()],
  ['displayCutout', WindowInsetsType.displayCutout()],
  ['ime', WindowInsetsType.ime()],
  ['systemGestures', WindowInsetsType.systemGestures()],
  ['tappableElement', WindowInsetsType.tappableElement()],
]);

/**
 * @param {Activity} activity
 * @param {(dp: number) => number} px
 * @param {string} text
 * @param {number} size
 * @param {number} color
 */
function Label(activity, px, text, size, color) {
  const view = new TextView(activity);
  view.text = text;
  view.textSize = px(size);
  view.setTextColor(color);
  return view;
}

/** @param {number} color @param {number} radius */
function rounded(color, radius) {
  const shape = new GradientDrawable();
  shape.setColor(color);
  shape.setCornerRadius(radius);
  return shape;
}

/**
 * @param {Activity} activity
 * @param {(dp: number) => number} px
 * @param {number} color
 * @param {string} caption
 */
function Box(activity, px, color, caption) {
  const box = Label(activity, px, caption, 14, Color.WHITE);
  box.gravity = Gravity.CENTER;
  box.background = rounded(color, px(8));
  return box;
}

/**
 * @param {Activity} activity
 * @param {(dp: number) => number} px
 * @param {LinearLayout} container
 * @param {string} title
 * @param {string} note
 * @param {View} body
 * @param {LinearLayoutParams} [bodyLp]
 */
function add(activity, px, container, title, note, body, bodyLp) {
  const heading = Label(activity, px, title, 18, Color.parseColor('#1b1f2a'));
  const headingLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  headingLp.topMargin = px(26);
  const hint = Label(activity, px, note, 14, Color.parseColor('#5c6370'));
  const hintLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  hintLp.topMargin = px(4);
  hintLp.bottomMargin = px(8);
  container.addView(heading, headingLp);
  container.addView(hint, hintLp);
  container.addView(body, bodyLp ?? new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
}

/** @param {Activity} activity @param {(dp: number) => number} px */
function layoutPage(activity, px) {
  const column = new LinearLayout(activity);
  column.orientation = 'vertical';
  column.setPadding(px(20), px(16), px(20), px(32));

  const scroller = new ScrollView(activity);
  scroller.background = new ColorDrawable(Color.parseColor('#f4f5fa'));
  scroller.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(scroller);

  return { column, scroller };
}
