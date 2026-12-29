/// <reference types="@nacrejs/types/android" />
// Text on Android: start with a plain TextView, add fonts/truncation/shadows/lineHeight, then wrap as Text().

const PARAGRAPH = 'There is no DOM and no CSS here. A TextView wraps its text to its width and stops ' +
  'after maxLines lines; with ellipsize set to "end", the last line ends with an ellipsis. Set ' +
  'maxLines to UNLIMITED_LINES and the view grows to show every line, pushing the sections below it down the page.';
const UNLIMITED_LINES = 0x7fffffff;
// A bundled font under assets/fonts/, loaded once and shared across views
const RIGHTEOUS = Typeface.createFromAsset('fonts/Righteous-Regular.ttf');

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} n */
  const dp = (n) => Math.round(n * activity.density);
  const container = layoutPage(activity, dp);

  // 1. Simplest: a plain TextView
  const hello = new TextView(activity);
  hello.text = 'Hello, Nacre';
  hello.textSize = dp(24);
  hello.typeface = Typeface.create(null, { weight: 700 });
  hello.setTextColor(0xff1f2328);
  add(activity, dp, container, '1. Simple text view', hello);

  // 2. Sizes, weights, system families and a custom font from assets/
  const weights = [[14, 400], [18, 600], [24, 700], [30, 900]].map(([size, weight]) =>
    Text(activity, dp, `${size} dp, weight ${weight}`, { size, weight }));
  let step = 400;
  const stepper = Text(activity, dp, 'Tap me: weight 400', { size: 20, weight: step, color: 0xff1a73e8 });
  stepper.addEventListener('click', () => {
    step = step === 900 ? 100 : step + 100;
    stepper.text = `Tap me: weight ${step}`;
    stepper.typeface = Typeface.create(null, { weight: step });
  });
  const families = ['sans-serif', 'serif', 'monospace'].map((family) =>
    Text(activity, dp, `${family}: The quick brown fox`, { size: 17, typeface: Typeface.create(family) }));
  const customFont = Text(activity, dp, 'assets/ Righteous, The quick brown fox', { size: 21, typeface: RIGHTEOUS });
  add(activity, dp, container, '2. Weights, families & custom font', ...weights, stepper, ...families, customFont);

  // 3. Multi-line truncation (tap to expand) & ellipsis placement
  const paragraph = Text(activity, dp, PARAGRAPH, { size: 16 });
  paragraph.maxLines = 3;
  paragraph.ellipsize = 'end';
  const hint = Text(activity, dp, 'Tap the paragraph to expand', { size: 13, color: 0xff1a73e8 });
  let expanded = false;
  const toggle = () => {
    expanded = !expanded;
    paragraph.maxLines = expanded ? UNLIMITED_LINES : 3;
    hint.text = expanded ? 'Tap to collapse' : 'Tap the paragraph to expand';
    console.log(expanded ? 'paragraph expanded' : 'paragraph collapsed');
  };
  paragraph.addEventListener('click', toggle);
  hint.addEventListener('click', toggle);
  /** @type {TextUtilsTruncateAt[]} */
  const modes = ['start', 'middle', 'end'];
  const clipped = modes.map((mode) => {
    const line = Text(activity, dp, 'START of a sentence too long for one line, and then its END', { size: 15 });
    line.maxLines = 1;
    line.ellipsize = mode;
    return line;
  });
  add(activity, dp, container, '3. Truncation & ellipsize', paragraph, hint, ...clipped);

  // 4. Text shadow and line height
  const heavy = Typeface.create(null, { weight: 800 });
  const crisp = Text(activity, dp, 'Crisp shadow', { size: 28, color: 0xfff57c00, typeface: heavy });
  crisp.setShadowLayer(dp(1), dp(2), dp(2), 0xff6d4c41);
  const soft = Text(activity, dp, 'Soft shadow', { size: 28, typeface: heavy });
  soft.setShadowLayer(dp(6), 0, dp(3), 0x73000000);
  const glow = Text(activity, dp, 'Glow', { size: 28, typeface: heavy });
  glow.setShadowLayer(dp(10), 0, 0, 0xffff4081);
  const loose = Text(activity, dp, 'Loose, lineHeight 32 dp.\nMore room between the lines.', { size: 16 });
  loose.lineHeight = dp(32);
  add(activity, dp, container, '4. Shadow & lineHeight', crisp, soft, glow, loose);

  // 5. Put repeated TextView configuration behind one small Text() helper
  add(activity, dp, container, '5. Wrapped as Text({ size, weight, color })',
    Text(activity, dp, 'One declarative call builds any text view above.', { size: 16, weight: 600, color: 0xff0f766e }));

  console.log('text example ready');
});

/** Small wrapper built on TextView.
 * @param {Activity} activity
 * @param {(n: number) => number} dp
 * @param {string} value
 * @param {{ size?: number, weight?: number, color?: number, typeface?: Typeface }} [options] */
function Text(activity, dp, value, { size = 16, weight = 400, color = 0xff1f2328, typeface } = {}) {
  const view = new TextView(activity);
  view.text = value;
  view.textSize = dp(size);
  view.setTextColor(color);
  view.typeface = typeface ?? Typeface.create(null, { weight });
  return view;
}

// ---- Page layout ----
/** @param {Activity} activity @param {(n: number) => number} dp @param {LinearLayout} container @param {string} title @param {...View} views */
function add(activity, dp, container, title, ...views) {
  const heading = Text(activity, dp, title.toUpperCase(), { size: 13, weight: 600, color: 0xff6b7280 });
  heading.letterSpacing = 0.08;
  const block = new LinearLayout(activity);
  block.orientation = 'vertical';
  block.clipChildren = false;
  const blockLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  blockLp.setMargins(0, 0, 0, dp(26));
  block.addView(heading);
  for (const view of views) {
    const lp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
    lp.setMargins(0, dp(8), 0, 0);
    block.addView(view, lp);
  }
  container.addView(block, blockLp);
}

/** @param {Activity} activity @param {(n: number) => number} dp */
function layoutPage(activity, dp) {
  const column = new LinearLayout(activity);
  column.orientation = 'vertical';
  column.clipChildren = false;
  const scroller = new ScrollView(activity);
  scroller.background = new ColorDrawable(Color.WHITE);
  scroller.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

  /** @param {WindowInsets} wi */
  const applyInsets = (wi) => {
    const bars = wi.getInsets(WindowInsetsType.systemBars());
    const cutout = wi.getInsets(WindowInsetsType.displayCutout());
    const side = dp(20) + Math.max(bars.left, bars.right, cutout.left, cutout.right);
    column.setPadding(side, Math.max(bars.top, cutout.top) + dp(16), side, bars.bottom + dp(32));
  };
  scroller.addEventListener('insetschange', (ev) => applyInsets(ev.insets));
  activity.setContentView(scroller);
  if (scroller.rootWindowInsets) applyInsets(scroller.rootWindowInsets);
  scroller.requestApplyInsets();
  return column;
}
