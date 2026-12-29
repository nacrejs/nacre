/// <reference types="@nacrejs/types/android" />
// Custom adaptive icon and launch screen on Android: icon-foreground.png, icon-monochrome.png,
// iconBackground, launch.png and launchScreen.

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} n */
  const dp = (n) => Math.round(n * activity.density);
  const container = layoutPage(activity, dp);

  add(activity, dp, container, 'Adaptive icon (432×432)',
    'Artwork sits inside the center 264 px safe circle so any launcher mask keeps it intact.',
    row(activity, dp, 'icon-foreground.png', 'Foreground ring and dot layer'),
    row(activity, dp, 'iconBackground', '#1d4ed8 background color in nacre.config.json'),
    row(activity, dp, 'icon-monochrome.png', 'Single-color silhouette for Android 13+ themed icons'));

  add(activity, dp, container, 'Splash image (launch.png)',
    '1152×1152 transparent PNG; the center 768 px circle is shown on the splash screen.',
    row(activity, dp, 'Root file', 'launch.png sits next to nacre.config.json'));

  const modeLabel = Label(activity, dp, '', 15, true, 0xff1d4ed8);
  const updateMode = () => {
    const night = activity.configuration.isNightModeActive;
    modeLabel.text = night ? 'Dark theme -> #101826' : 'Light theme -> #ffffff';
  };
  updateMode();
  activity.addEventListener('configurationchange', updateMode);
  add(activity, dp, container, 'Splash background (launchScreen)',
    'Toggle Dark theme and cold-relaunch to test both launchScreen colors.',
    modeLabel);

  console.log('icon-launch example ready');
});

// ---- Helpers & page layout ----
const BOLD = Typeface.create(null, { weight: 600 });

/** @param {Activity} activity @param {(n: number) => number} dp @param {string} text @param {number} size @param {boolean} [bold] @param {number} [color] */
function Label(activity, dp, text, size, bold = false, color = 0xff1b1f2a) {
  const view = new TextView(activity);
  view.text = text;
  view.textSize = dp(size);
  if (bold) view.typeface = BOLD;
  view.setTextColor(color);
  return view;
}

/** @param {Activity} activity @param {(n: number) => number} dp @param {string} name @param {string} detail */
function row(activity, dp, name, detail) {
  const box = new LinearLayout(activity);
  box.orientation = 'vertical';
  const lp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  lp.setMargins(0, dp(8), 0, 0);
  box.layoutParams = lp;
  box.addView(Label(activity, dp, name, 14, true, 0xff1b1f2a));
  box.addView(Label(activity, dp, detail, 13, false, 0xff6b7280));
  return box;
}

/** @param {number} color @param {number} radiusPx */
function rounded(color, radiusPx) {
  const shape = new GradientDrawable();
  shape.setColor(color);
  shape.setCornerRadius(radiusPx);
  return shape;
}

/** @param {Activity} activity @param {(n: number) => number} dp @param {LinearLayout} container @param {string} title @param {string} hint @param {...View} views */
function add(activity, dp, container, title, hint, ...views) {
  const heading = Label(activity, dp, title, 16, true, 0xff1b1f2a);
  const headingLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  headingLp.setMargins(0, 0, 0, dp(6));
  container.addView(heading, headingLp);

  const card = new LinearLayout(activity);
  card.orientation = 'vertical';
  card.background = rounded(Color.WHITE, dp(12));
  card.setPadding(dp(14), dp(12), dp(14), dp(12));
  const caption = Label(activity, dp, hint, 13, false, 0xff6b7280);
  card.addView(caption);
  for (const view of views) {
    if (!view.layoutParams) {
      const lp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
      lp.setMargins(0, dp(8), 0, 0);
      view.layoutParams = lp;
    }
    card.addView(view);
  }
  const cardLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  cardLp.setMargins(0, 0, 0, dp(16));
  container.addView(card, cardLp);
}

/** @param {Activity} activity @param {(n: number) => number} dp */
function layoutPage(activity, dp) {
  const scroller = new ScrollView(activity);
  scroller.background = new ColorDrawable(0xfff2f2f7);
  const container = new LinearLayout(activity);
  container.orientation = 'vertical';
  scroller.addView(container, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

  /** @param {WindowInsets} wi */
  const applyInsets = (wi) => {
    const bars = wi.getInsets(WindowInsetsType.systemBars());
    const cutout = wi.getInsets(WindowInsetsType.displayCutout());
    const ime = wi.getInsets(WindowInsetsType.ime());
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right) + dp(16);
    container.setPadding(
      side,
      Math.max(bars.top, cutout.top) + dp(16),
      side,
      Math.max(bars.bottom, ime.bottom) + dp(24),
    );
  };
  scroller.addEventListener('insetschange', (ev) => applyInsets(ev.insets));
  activity.setContentView(scroller);
  if (scroller.rootWindowInsets) applyInsets(scroller.rootWindowInsets);
  scroller.requestApplyInsets();
  return container;
}
