/// <reference types="@nacrejs/types/android" />
//
// Your Nacre app. This one file builds the whole UI: a title and a button that counts taps.
// npm start (nacre run) copies it into the app and runs it on an emulator or phone, with
// console.log output in the terminal; edit it and run again.
//
// To use npm packages or TypeScript, bundle them into one file (esbuild with --format=iife) and set
// "entry" in nacre.config.json to that file.

// An activity is the screen Android gives the app. Android can destroy it and create a new one
// (when the user leaves the app, for example), so the UI goes into each one that is created
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} dp */
  const px = (dp) => Math.round(dp * activity.density);

  const root = new FrameLayout(activity);
  root.background = new ColorDrawable(Color.WHITE);

  const column = new LinearLayout(activity);
  column.orientation = 'vertical';

  const title = new TextView(activity);
  title.text = 'Hello, Nacre';
  title.setTextSize(2, 28);
  title.setTextColor(Color.parseColor('#1d1d1f'));
  const titleLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  titleLp.gravity = Gravity.CENTER_HORIZONTAL;
  title.layoutParams = titleLp;

  const shape = new GradientDrawable();
  shape.setColor(Color.parseColor('#3366cc'));
  shape.setCornerRadius(px(12));

  const button = new TextView(activity);
  button.text = 'Tap me';
  button.setTextSize(2, 18);
  button.setTextColor(Color.WHITE);
  button.background = shape;
  button.setPadding(px(24), px(12), px(24), px(12));
  const btnLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  btnLp.gravity = Gravity.CENTER_HORIZONTAL;
  btnLp.setMargins(0, px(24), 0, 0);
  button.layoutParams = btnLp;

  let taps = 0;
  button.addEventListener('click', () => {
    taps++;
    title.text = taps === 1 ? 'Tapped once' : 'Tapped ' + taps + ' times';
    console.log('tapped ' + taps);
  });

  column.addView(title);
  column.addView(button);
  root.addView(
    column,
    new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, Gravity.CENTER),
  );
  activity.setContentView(root);

  // Keep clear of the status bar and the navigation bar: pad the root by what they take up
  const fitBars = () => {
    const insets = root.rootWindowInsets;
    if (insets === null) return;
    const bars = insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(bars.left, bars.top, bars.right, bars.bottom);
  };
  root.addEventListener('insetschange', fitBars);
  fitBars();

  console.log('Hello from Nacre');
});
