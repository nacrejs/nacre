// Acceptance step for LayoutParams, FrameLayout, ScrollView (sync scroll),
// HorizontalScrollView, ImageView, EditText (sync input/editoraction),
// Activity.currentFocus, and soft input control.

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepWidgets(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // 1. Constants & LayoutParams hierarchy
  assert('widgets: LayoutParams.MATCH_PARENT === -1', LayoutParams.MATCH_PARENT, -1);
  assert('widgets: LayoutParams.WRAP_CONTENT === -2', LayoutParams.WRAP_CONTENT, -2);

  const root = new FrameLayout(activity);
  root.setPadding(40, 260, 40, 40);
  root.touchIntercept = 'vertical';
  assert('widgets: FrameLayout instanceof ViewGroup', root instanceof ViewGroup, true);
  assert('widgets: FrameLayout touchIntercept === vertical', root.touchIntercept, 'vertical');

  const box = new LinearLayout(activity);
  box.orientation = 'vertical';
  const boxLp = new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT, Gravity.TOP | Gravity.START);
  boxLp.setMargins(8, 12, 8, 12);
  assert('widgets: MarginLayoutParams leftMargin === 8', boxLp.leftMargin, 8);
  assert('widgets: FrameLayoutParams gravity 设置生效', boxLp.gravity, Gravity.TOP | Gravity.START);
  root.addView(box, boxLp);
  assert('widgets: View.layoutParams 返回具体 FrameLayoutParams 实例', box.layoutParams instanceof FrameLayoutParams, true);

  // 2. ImageView + View transforms
  const img = new ImageView(activity);
  // In Android ImageView, setAdjustViewBounds(true) resets scaleType to fitCenter, so set it first.
  img.adjustViewBounds = true;
  img.scaleType = 'centerCrop';
  img.imageAlpha = 200;
  const bmp = Bitmap.createBitmap(24, 24, 'argb8888');
  bmp.eraseColor(Color.MAGENTA);
  img.setImageBitmap(bmp);
  assert('widgets: ImageView.scaleType === centerCrop', img.scaleType, 'centerCrop');
  assert('widgets: ImageView.drawable 非空', img.drawable !== null, true);
  img.drawable = null;
  assert('widgets: ImageView.drawable = null 清空 drawable', img.drawable, null);
  const redDrawable = new ColorDrawable(Color.RED);
  img.drawable = redDrawable;
  assert('widgets: ImageView.drawable = ColorDrawable 写入生效', img.drawable instanceof ColorDrawable, true);
  img.setImageDrawable(null);
  assert('widgets: ImageView setImageDrawable(null) 清空 drawable', img.drawable, null);
  img.setImageBitmap(bmp);

  img.scaleX = 1.25;
  img.scaleY = 0.75;
  img.rotation = 15;
  assert('widgets: View scaleX/rotation 读写', Math.abs(img.scaleX - 1.25) < 0.01 && Math.abs(img.rotation - 15) < 0.01, true);

  const imgLp = new LinearLayoutParams(120, 120, 0);
  imgLp.gravity = Gravity.CENTER_HORIZONTAL;
  box.addView(img, imgLp);
  assert('widgets: LinearLayoutParams 返回精确类型', img.layoutParams instanceof LinearLayoutParams, true);

  // 3. EditText: InputType, EditorInfo, synchronous input event, selection, focus, soft input
  const edit = new EditText(activity);
  edit.hint = 'WidgetInput';
  edit.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS;
  edit.imeOptions = EditorInfo.IME_ACTION_SEARCH;
  edit.setSingleLine(true);

  let syncInputCalls = 0;
  let lastInputText = '';
  edit.addEventListener('input', (e) => {
    syncInputCalls += 1;
    lastInputText = e.text;
  });

  // Changing inputType must NOT dispatch a synthetic input event
  edit.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;
  assert('widgets: 设置 EditText.inputType 不触发 input 事件', syncInputCalls, 0);

  const actionEvt = new EditorActionEvent('editoraction', { action: 'search', cancelable: true });
  assert('widgets: EditorActionEvent.action === search', actionEvt.action, 'search');

  edit.text = 'hello';
  // TextWatcher runs synchronously inside setText
  assert('widgets: EditText 赋值 text 同步触发 input 事件', syncInputCalls >= 1 && lastInputText === 'hello', true);
  edit.setSelection(1, 4);
  assert('widgets: EditText.setSelection(1, 4) 生效', edit.selectionStart === 1 && edit.selectionEnd === 4, true);
  edit.selectAll();
  assert('widgets: EditText.selectAll 选中全部', edit.selectionStart === 0 && edit.selectionEnd === 5, true);

  box.addView(edit, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT, 0));

  // 4. ScrollView & HorizontalScrollView + synchronous scroll event
  const sv = new ScrollView(activity);
  sv.isFillViewport = false;
  sv.touchIntercept = 'horizontal';
  const tall = new LinearLayout(activity);
  tall.orientation = 'vertical';
  const tallSpacer = new View(activity);
  tallSpacer.minimumHeight = 2000;
  tall.addView(tallSpacer, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 2000));
  sv.addView(tall, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  box.addView(sv, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 300, 0));

  const hsv = new HorizontalScrollView(activity);
  const wide = new View(activity);
  wide.minimumWidth = 2000;
  hsv.addView(wide, new FrameLayoutParams(2000, 80));
  box.addView(hsv, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 80, 0));

  const laidOut = new Promise((resolve) => {
    let seen = 0;
    const done = () => { if (++seen >= 2) resolve(true); };
    sv.addEventListener('layout', done, { once: true });
    hsv.addEventListener('layout', done, { once: true });
    setTimeout(() => resolve(false), 3000);
  });
  activity.setContentView(root);
  await laidOut;

  let syncScrollCount = 0;
  let lastScrollY = -1;
  sv.addEventListener('scroll', (e) => {
    syncScrollCount += 1;
    lastScrollY = e.scrollY;
  });
  sv.scrollTo(0, 240);
  // Synchronous ScrollEvent fires on the spot without waiting for next frame/tick
  assert('widgets: ScrollView.scrollTo 同步触发 scroll 事件 (scrollY=240)', syncScrollCount === 1 && lastScrollY === 240, true);
  assert('widgets: ScrollView.scrollY === 240', sv.scrollY, 240);

  let hScrollX = -1;
  hsv.addEventListener('scroll', (e) => { hScrollX = e.scrollX; });
  hsv.scrollTo(150, 0);
  assert('widgets: HorizontalScrollView.scrollTo 同步触发 scroll 事件 (scrollX=150)', hScrollX, 150);

  // 5. Activity.currentFocus & View.findFocus & soft input control
  edit.isFocusableInTouchMode = true;
  const focused = edit.requestFocus();
  assert('widgets: EditText.requestFocus() 返回 true', focused, true);
  assert('widgets: activity.currentFocus === edit', activity.currentFocus, edit);
  assert('widgets: activity.currentFocus instanceof EditText', activity.currentFocus instanceof EditText, true);
  assert('widgets: root.findFocus() === edit', root.findFocus(), edit);

  const shown = activity.showSoftInput(edit);
  const hidden = activity.hideSoftInput(edit);
  assert('widgets: showSoftInput/hideSoftInput 返回 boolean', typeof shown === 'boolean' && typeof hidden === 'boolean', true);

  edit.clearFocus();
}
