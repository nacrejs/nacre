/// <reference types="@nacrejs/types/android" />
// Touch and animation on Android: pressed feedback + click, drag/pinch with spring return,
// view.animate() + ValueAnimator, and requestAnimationFrame.

application.addEventListener('activitycreate', ({ activity }) => {
  /** @param {number} dp */
  const px = (dp) => Math.round(dp * activity.density);
  const container = layoutPage(activity, px);

  // 1. Tap: foreground overlay draws pressed feedback; click counts taps
  const button = new TextView(activity);
  button.text = 'Tap me';
  button.setTextColor(Color.WHITE);
  button.gravity = Gravity.CENTER;
  button.background = rounded(Color.parseColor('#3366cc'), px(14));
  const pressedOverlay = new ColorDrawable(Color.argb(0x44, 0xff, 0xff, 0xff));
  button.addEventListener('touchstart', () => { button.foreground = pressedOverlay; });
  button.addEventListener('touchend', () => { button.foreground = null; });
  button.addEventListener('touchcancel', () => { button.foreground = null; });
  section(activity, px, container, '1. Tap', px(96))
    .addView(button, new FrameLayoutParams(px(220), px(56), Gravity.CENTER));
  let taps = 0;
  button.addEventListener('click', () => {
    taps += 1;
    button.text = `Tapped ${taps} ${taps === 1 ? 'time' : 'times'}`;
    console.log(`tapped ${taps} times`);
  });

  // 2. Drag & pinch gestures with a spring-like return on release
  const stage = section(activity, px, container, '2. Drag and pinch anywhere in the box', px(260));
  const card = new View(activity);
  card.background = rounded(Color.parseColor('#5856d6'), px(20));
  stage.addView(card, new FrameLayoutParams(px(120), px(120), Gravity.CENTER));

  let prevCx = 0;
  let prevCy = 0;
  let prevSpan = 0;
  let settle = new AbortController();

  stage.addEventListener('touchstart', (ev) => {
    settle.abort();
    stage.requestDisallowInterceptTouchEvent(true);
    const m = measurePointers(ev.pointers);
    prevCx = m.cx;
    prevCy = m.cy;
    prevSpan = m.span;
  });
  stage.addEventListener('touchmove', (ev) => {
    if (ev.pointers.length === 0) return;
    const m = measurePointers(ev.pointers);
    card.translationX += m.cx - prevCx;
    card.translationY += m.cy - prevCy;
    if (ev.pointers.length >= 2 && prevSpan > 0 && m.span > 0) {
      card.scaleX = Math.min(2.5, Math.max(0.5, card.scaleX * (m.span / prevSpan)));
      card.scaleY = card.scaleX;
    }
    prevCx = m.cx;
    prevCy = m.cy;
    prevSpan = m.span;
  });
  /** @param {MotionEvent} [ev] */
  const release = (ev) => {
    const remaining = ev ? ev.pointers.filter((_, i) => i !== ev.actionIndex) : [];
    if (remaining.length > 0) {
      const m = measurePointers(remaining);
      prevCx = m.cx;
      prevCy = m.cy;
      prevSpan = m.span;
      return;
    }
    stage.requestDisallowInterceptTouchEvent(false);
    settle = new AbortController();
    card.animate({ translationX: 0, translationY: 0 }, {
      duration: 500,
      interpolator: new OvershootInterpolator(),
      signal: settle.signal,
    }).catch(() => {});
  };
  stage.addEventListener('touchend', release);
  stage.addEventListener('touchcancel', () => release());

  // 3. Property animation: view.animate() + ValueAnimator for color
  const propArea = section(activity, px, container, '3. Tap to animate the box', px(120));
  const boxColor = rounded(Color.parseColor('#30b0c7'), 0);
  const box = new View(activity);
  box.background = boxColor;
  box.translationX = -px(100);
  propArea.addView(box, new FrameLayoutParams(px(56), px(56), Gravity.CENTER));
  const ease = new PathInterpolator({ x1: 0.4, y1: 0, x2: 0.2, y2: 1 });
  const tint = new ValueAnimator({ values: ['#30b0c7', '#ff2d55'], duration: 600, interpolator: ease });
  tint.addEventListener('update', () => {
    if (typeof tint.animatedValue === 'string') {
      boxColor.setColor(Color.parseColor(tint.animatedValue));
    }
  });
  let moved = false;
  propArea.addEventListener('click', async () => {
    moved = !moved;
    if (moved) tint.start();
    else tint.reverse();
    const finished = await box.animate({
      translationX: moved ? px(100) : -px(100),
      scaleX: moved ? 1.6 : 1,
      scaleY: moved ? 1.6 : 1,
      alpha: moved ? 0.5 : 1,
    }, { duration: 600, interpolator: ease });
    console.log('property animation ' + (finished ? 'finished' : 'interrupted'));
  });

  // 4. Per-frame animation: requestAnimationFrame runs before each frame
  const frameArea = section(activity, px, container, '4. Per-frame loop (tap to stop or start)', px(190));
  const fpsText = new TextView(activity);
  frameArea.addView(fpsText, new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, Gravity.CENTER));
  const dot = new View(activity);
  dot.background = rounded(Color.parseColor('#34c759'), px(11));
  frameArea.addView(dot, new FrameLayoutParams(px(22), px(22), Gravity.CENTER));
  let handle = 0;
  let last = 0;
  const orbitRadius = px(70);
  /** @param {number} time */
  const frame = (time) => {
    const angle = time / 1000 * Math.PI;
    dot.translationX = Math.cos(angle) * orbitRadius;
    dot.translationY = Math.sin(angle) * orbitRadius;
    if (last > 0 && time - last < 1000) fpsText.text = Math.round(1000 / (time - last)) + ' fps';
    last = time;
    handle = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(handle);
    handle = 0;
    last = 0;
    fpsText.text = 'stopped';
  };
  frameArea.addEventListener('click', () => {
    if (handle === 0) handle = requestAnimationFrame(frame);
    else stop();
  });
  activity.addEventListener('stop', stop);
  handle = requestAnimationFrame(frame);

  console.log('touch-animation example ready');
});

// ---- Page layout & helpers ----
/** @param {readonly MotionEventPointer[]} pts */
function measurePointers(pts) {
  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  const cx = sx / pts.length;
  const cy = sy / pts.length;
  let span = 0;
  if (pts.length >= 2) {
    for (const p of pts) span += Math.hypot(p.x - cx, p.y - cy);
    span /= pts.length;
  }
  return { cx, cy, span };
}

/**
 * @param {Activity} activity
 * @param {(dp: number) => number} px
 * @param {LinearLayout} container
 * @param {string} title
 * @param {number} height
 */
function section(activity, px, container, title, height) {
  const heading = new TextView(activity);
  heading.text = title;
  heading.textSize = px(17);
  heading.typeface = Typeface.create(null, { weight: 700 });
  const headingLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  headingLp.topMargin = px(22);
  headingLp.bottomMargin = px(10);

  const area = new FrameLayout(activity);
  area.background = rounded(Color.parseColor('#f1f3f8'), px(16));
  container.addView(heading, headingLp);
  container.addView(area, new LinearLayoutParams(LayoutParams.MATCH_PARENT, height));
  return area;
}

/** @param {number} color @param {number} radius */
function rounded(color, radius) {
  const drawable = new GradientDrawable();
  drawable.setColor(color);
  drawable.setCornerRadius(radius);
  return drawable;
}

/** @param {Activity} activity @param {(dp: number) => number} px */
function layoutPage(activity, px) {
  const column = new LinearLayout(activity);
  column.orientation = 'vertical';

  const scroller = new ScrollView(activity);
  scroller.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(scroller);

  scroller.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    const cutout = ev.insets.getInsets(WindowInsetsType.displayCutout());
    const side = px(16) + Math.max(bars.left, bars.right, cutout.left, cutout.right);
    column.setPadding(side, Math.max(bars.top, cutout.top) + px(8), side, Math.max(bars.bottom, cutout.bottom) + px(32));
  });
  scroller.requestApplyInsets();
  return column;
}
