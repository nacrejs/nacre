/// <reference types="@nacrejs/types/android" />
// Images on Android: start simple with ImageView, add styling, fetch and GIF, then wrap them as Image().

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} n */
  const dp = (n) => Math.round(n * activity.density);
  const container = layoutPage(activity, dp);

  // 1. Simplest: decode a bundled image from assets/
  const local = new ImageView(activity);
  local.adjustViewBounds = true;
  local.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  AImageDecoder.decodeDrawable('photo.png').then((photo) => { local.drawable = photo; });
  add(activity, dp, container, '1. Local image', local);

  // 2. Crop, rounded corners, border and elevation shadow
  const outline = new GradientDrawable();
  outline.setColor(Color.WHITE);
  outline.setCornerRadius(dp(16));
  outline.setStroke(dp(3), 0xff2563eb);
  const card = new ImageView(activity);
  card.scaleType = 'centerCrop';
  card.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, dp(140));
  card.background = outline;
  card.clipToOutline = true;
  card.elevation = dp(8);
  AImageDecoder.decodeDrawable('photo.png').then((photo) => { card.drawable = photo; });
  add(activity, dp, container, '2. Crop, corners, border & shadow', card);

  // 3. Network image: fetch -> Blob -> AImageDecoder.decodeBitmap()
  const remote = new ImageView(activity);
  remote.scaleType = 'centerCrop';
  remote.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, dp(160));
  remote.background = new ColorDrawable(0xfff3f4f6);
  fetch('https://picsum.photos/id/1015/600/400')
    .then((res) => res.blob())
    .then((blob) => AImageDecoder.decodeBitmap(blob))
    .then((bitmap) => { remote.drawable = new BitmapDrawable(activity, bitmap); });
  add(activity, dp, container, '3. Network image', remote);

  // 4. Animated GIF: AnimatedImageDrawable needs start() to play
  const gif = new ImageView(activity);
  gif.layoutParams = new LinearLayoutParams(dp(96), dp(96));
  AImageDecoder.decodeDrawable('spinner.gif').then((drawable) => {
    gif.drawable = drawable;
    if (drawable instanceof AnimatedImageDrawable) drawable.start();
  });
  add(activity, dp, container, '4. Animated GIF', gif);

  // 5. Wrap the steps above into one tiny declarative helper
  add(activity, dp, container, '5. Wrapped as Image({ source })',
    Image(activity, dp, { source: 'https://picsum.photos/id/1015/600/400', height: 140, radius: 16 }));

  console.log('image example ready');
});

/** Small wrapper built on the primitives above.
 * @param {Activity} activity
 * @param {(n: number) => number} dp
 * @param {{ source: string, height?: number, scaleType?: ImageView['scaleType'], radius?: number }} options */
function Image(activity, dp, { source, height = 160, scaleType = 'centerCrop', radius = 0 }) {
  const view = new ImageView(activity);
  view.scaleType = scaleType;
  view.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, dp(height));
  if (radius > 0) {
    const bg = new GradientDrawable();
    bg.setColor(0xfff3f4f6);
    bg.setCornerRadius(dp(radius));
    view.background = bg;
    view.clipToOutline = true;
  }

  if (source.startsWith('http://') || source.startsWith('https://')) {
    if (view.background === null) view.background = new ColorDrawable(0xfff3f4f6);
    fetch(source)
      .then((res) => res.blob())
      .then((blob) => AImageDecoder.decodeBitmap(blob))
      .then((bitmap) => { view.drawable = new BitmapDrawable(activity, bitmap); });
  } else {
    AImageDecoder.decodeDrawable(source).then((drawable) => {
      view.drawable = drawable;
      if (drawable instanceof AnimatedImageDrawable) drawable.start();
    });
  }
  return view;
}

// ---- Page layout ----
/** @param {Activity} activity @param {(n: number) => number} dp @param {LinearLayout} container @param {string} title @param {View} view */
function add(activity, dp, container, title, view) {
  const heading = new TextView(activity);
  heading.text = title;
  heading.textSize = dp(16);
  heading.typeface = Typeface.create(null, { weight: 600 });
  heading.setTextColor(0xff111827);
  const headingLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  headingLp.setMargins(0, 0, 0, dp(8));

  const block = new LinearLayout(activity);
  block.orientation = 'vertical';
  const blockLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  blockLp.setMargins(0, 0, 0, dp(24));
  block.addView(heading, headingLp);
  block.addView(view);
  container.addView(block, blockLp);
}

/** @param {Activity} activity @param {(n: number) => number} dp */
function layoutPage(activity, dp) {
  const column = new LinearLayout(activity);
  column.orientation = 'vertical';
  column.setPadding(dp(20), dp(16), dp(20), dp(32));
  column.clipToPadding = false;

  const scroller = new ScrollView(activity);
  scroller.background = new ColorDrawable(Color.WHITE);
  scroller.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

  /** @param {WindowInsets} wi */
  const applyInsets = (wi) => {
    const bars = wi.getInsets(WindowInsetsType.systemBars());
    const cutout = wi.getInsets(WindowInsetsType.displayCutout());
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    scroller.setPadding(side, Math.max(bars.top, cutout.top), side, bars.bottom);
  };
  scroller.addEventListener('insetschange', (ev) => applyInsets(ev.insets));
  activity.setContentView(scroller);
  if (scroller.rootWindowInsets) applyInsets(scroller.rootWindowInsets);
  scroller.requestApplyInsets();
  return column;
}
