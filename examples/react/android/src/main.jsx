/// <reference types="@nacrejs/types/android" />
// The entry: for each activity, build a scrolling root LinearLayout and let React render <App />
// into it. Bundled into dist/main.js by `npm run build`; see ../README.md for the bundling parameters.
//
// The runtime lives as long as the process, while activities come and go: this file runs once, and
// each new activity (after the user backed out and came back) gets a fresh React root.
import { App } from './App.jsx';
import { render, unmount } from './reconciler.js';

/** Each activity's root, to unmount it when the activity is destroyed @type {WeakMap<Activity, LinearLayout>} */
const roots = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} n */
  const dp = (n) => Math.round(n * activity.density);

  const scroller = new ScrollView(activity);
  scroller.background = new ColorDrawable(0xfff2f2f7);
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  scroller.addView(root, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(scroller);

  /** @param {WindowInsets} wi */
  const applyInsets = (wi) => {
    const bars = wi.getInsets(WindowInsetsType.systemBars());
    const cutout = wi.getInsets(WindowInsetsType.displayCutout());
    const ime = wi.getInsets(WindowInsetsType.ime());
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right) + dp(16);
    root.setPadding(
      side,
      Math.max(bars.top, cutout.top) + dp(16),
      side,
      Math.max(bars.bottom, ime.bottom) + dp(24),
    );
  };
  scroller.addEventListener('insetschange', (ev) => applyInsets(ev.insets));
  if (scroller.rootWindowInsets) applyInsets(scroller.rootWindowInsets);
  scroller.requestApplyInsets();

  render(<App density={activity.density} />, root, activity);
  roots.set(activity, root);
  console.log('react example ready');
});

// The activity is going away: unmount, so effects clean up (the ticker clears its timer)
application.addEventListener('activitydestroy', (e) => {
  const root = roots.get(e.activity);
  if (root) unmount(root);
});
