/// <reference types="@nacrejs/types/android" />
// Text input on Android: start with a plain EditText, add IME actions, input filtering,
// multi-line input with insets animation, then wrap repeated setup in Field().

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} dp */
  const px = (dp) => Math.round(dp * activity.density);
  const container = layoutPage(activity, px);

  // 1. Simplest: a single-line text field
  const name = styleField(activity, px, new EditText(activity));
  name.hint = 'Your name';
  name.setSingleLine(true);
  name.imeOptions = EditorInfo.IME_ACTION_NEXT;
  add(activity, px, container, '1. Single line', name);

  // 2. Input type & Done action key
  const email = styleField(activity, px, new EditText(activity));
  email.hint = 'you@example.com';
  email.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;
  email.setSingleLine(true);
  email.imeOptions = EditorInfo.IME_ACTION_DONE;
  email.addEventListener('editoraction', (ev) => {
    ev.preventDefault();
    activity.hideSoftInput(email);
    email.clearFocus();
    console.log(`submitted: ${name.text}, ${email.text}`);
  });
  add(activity, px, container, '2. Action key: Done', email);

  // 3. Filter input with maxLength + input listener
  const code = styleField(activity, px, new EditText(activity));
  code.hint = '6-digit code';
  code.inputType = InputType.TYPE_CLASS_NUMBER;
  code.maxLength = 6;
  const codeHint = caption(activity, px, '0 / 6 digits');
  let filtering = false;
  code.addEventListener('input', (ev) => {
    if (filtering) return;
    const clean = ev.text.replace(/[^0-9]/g, '');
    if (clean !== ev.text) {
      filtering = true;
      code.text = clean;
      code.setSelection(clean.length);
      filtering = false;
      codeHint.text = 'Digits only';
      codeHint.setTextColor(Color.parseColor('#dc2626'));
      return;
    }
    codeHint.text = `${clean.length} / 6 digits`;
    codeHint.setTextColor(Color.parseColor('#6b7280'));
  });
  add(activity, px, container, '3. Digits only (maxLength + input)', code, codeHint);

  // 4. Multi-line field
  const notes = styleField(activity, px, new EditText(activity));
  notes.hint = 'Notes';
  notes.minLines = 4;
  notes.gravity = Gravity.TOP | Gravity.START;
  add(activity, px, container, '4. Multi-line', notes);

  // 5. Wrap repeated setup into a tiny declarative helper
  add(activity, px, container, '5. Wrapped as Field({ hint })',
    Field(activity, px, {
      hint: 'Search...',
      imeOptions: EditorInfo.IME_ACTION_SEARCH,
      onSubmit: (text) => console.log('search: ' + text),
    }));

  console.log('input example ready');
});

/** Small wrapper built on EditText.
 * @param {Activity} activity
 * @param {(dp: number) => number} px
 * @param {{ hint?: string, imeOptions?: number, onSubmit?: (value: string) => void }} [options] */
function Field(activity, px, { hint = '', imeOptions = EditorInfo.IME_ACTION_DONE, onSubmit } = {}) {
  const field = styleField(activity, px, new EditText(activity));
  field.hint = hint;
  field.setSingleLine(true);
  field.imeOptions = imeOptions;
  field.addEventListener('editoraction', (ev) => {
    ev.preventDefault();
    activity.hideSoftInput(field);
    field.clearFocus();
    onSubmit?.(field.text);
  });
  return field;
}

// ---- Page layout (follows window insets animations with a Hide keyboard bar) ----
/** @param {Activity} activity @param {(dp: number) => number} px @param {EditText} field */
function styleField(activity, px, field) {
  const look = new GradientDrawable();
  look.setColor(Color.parseColor('#f2f3f5'));
  look.setCornerRadius(px(8));
  field.background = look;
  field.textSize = px(17);
  field.setPadding(px(12), px(10), px(12), px(10));
  field.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  return field;
}

/** @param {Activity} activity @param {(dp: number) => number} px @param {LinearLayout} container @param {string} title @param {...View} views */
function add(activity, px, container, title, ...views) {
  const heading = new TextView(activity);
  heading.text = title;
  heading.textSize = px(17);
  heading.typeface = Typeface.create(null, { weight: 600 });
  heading.setTextColor(Color.parseColor('#111827'));
  const headingLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  headingLp.bottomMargin = px(8);

  const block = new LinearLayout(activity);
  block.orientation = 'vertical';
  const blockLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  blockLp.topMargin = px(22);
  block.addView(heading, headingLp);
  for (const view of views) block.addView(view);
  container.addView(block, blockLp);
}

/** @param {Activity} activity @param {(dp: number) => number} px @param {string} text */
function caption(activity, px, text) {
  const view = new TextView(activity);
  view.text = text;
  view.textSize = px(13);
  view.setTextColor(Color.parseColor('#6b7280'));
  const lp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  lp.topMargin = px(6);
  view.layoutParams = lp;
  return view;
}

/** @param {Activity} activity @param {(dp: number) => number} px */
function layoutPage(activity, px) {
  activity.softInputAdjust = 'resize';
  const column = new LinearLayout(activity);
  column.orientation = 'vertical';
  column.setPadding(px(20), 0, px(20), px(24));

  const scroller = new ScrollView(activity);
  scroller.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

  const bar = new TextView(activity);
  bar.text = 'Hide keyboard';
  bar.textSize = px(16);
  bar.setTextColor(Color.parseColor('#2563eb'));
  bar.typeface = Typeface.create(null, { weight: 600 });
  bar.gravity = Gravity.END;
  bar.background = new ColorDrawable(Color.parseColor('#f2f3f5'));
  bar.setPadding(px(20), px(14), px(20), px(14));

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.addView(scroller, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1));
  root.addView(bar, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(root);
  bar.addEventListener('click', () => {
    const focused = activity.currentFocus;
    activity.hideSoftInput(focused);
    focused?.clearFocus();
  });

  /** @param {WindowInsets} insets */
  const place = (insets) => {
    const bars = insets.getInsets(WindowInsetsType.systemBars());
    const cutout = insets.getInsets(WindowInsetsType.displayCutout());
    const ime = insets.getInsets(WindowInsetsType.ime());
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    root.setPadding(side, Math.max(bars.top, cutout.top), side, 0);
    bar.setPadding(px(20), px(14), px(20), px(14) + Math.max(ime.bottom, bars.bottom));
  };

  let animating = false;
  activity.addEventListener('windowinsetsanimationprepare', () => { animating = true; });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) place(ev.windowInsets);
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    animating = false;
    if (root.rootWindowInsets !== null) place(root.rootWindowInsets);
    const active = activity.currentFocus;
    if (active === null) return;
    for (let i = 0; i < column.childCount; i++) {
      const block = column.getChildAt(i);
      if (!(block instanceof ViewGroup)) continue;
      let contains = false;
      for (let j = 0; j < block.childCount; j++) {
        if (block.getChildAt(j) === active) {
          contains = true;
          break;
        }
      }
      if (contains) {
        if (block.bottom > scroller.scrollY + scroller.height) {
          scroller.smoothScrollTo(0, block.bottom - scroller.height);
        } else if (block.top < scroller.scrollY) {
          scroller.smoothScrollTo(0, block.top);
        }
        break;
      }
    }
  });
  root.addEventListener('insetschange', (ev) => {
    if (!animating) place(ev.insets);
  });
  root.requestApplyInsets();
  return column;
}
