# Creating a text input

This guide explains how to accept and manage user text input with [`EditText`](../api/edit-text.md): styling and hints, reading and writing text and selection, handling `input` events, choosing keyboards with [`InputType`](../api/input-type.md), handling action keys with [`EditorInfo`](../api/editor-info.md) and `editoraction`, limiting length, and controlling focus and the soft keyboard.

## Recommended practices

- **Give the input a background and padding.** A newly created `EditText` has no background or padding; assign a [`GradientDrawable`](../api/gradient-drawable.md) and call `setPadding(...)`.
- **Call `setSingleLine(true)` for single-line fields** and pair it with `imeOptions = EditorInfo.IME_ACTION_DONE` (or `IME_ACTION_SEARCH` / `IME_ACTION_NEXT`).
- **Set `inputType` bitmasks according to content**: `InputType.TYPE_CLASS_NUMBER` for digits, `InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD` for passwords, and `InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS` for emails.
- **Call `event.preventDefault()` in `editoraction`** when handling search, submission, or dismissing the keyboard yourself.
- **Use `maxLength`** to enforce maximum character counts.

## First example

Add a single-line input field at the top of a page that updates a label on every change and dismisses the keyboard when Done is pressed.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const px = (dp) => Math.round(dp * activity.density);

  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.setPadding(px(16), px(24), px(16), px(16));

  const box = new GradientDrawable();
  box.setColor(Color.parseColor('#f2f3f5'));
  box.cornerRadius = px(8);

  const field = new EditText(activity);
  field.hint = 'Enter your name';
  field.setSingleLine(true);
  field.imeOptions = EditorInfo.IME_ACTION_DONE;
  field.textSize = px(18);
  field.background = box;
  field.setPadding(px(12), px(10), px(12), px(10));
  field.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);

  const greeting = new TextView(activity);
  greeting.text = 'Hello';
  const greetingLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  greetingLp.topMargin = px(12);
  greeting.layoutParams = greetingLp;

  field.addEventListener('input', (ev) => {
    greeting.text = ev.text === '' ? 'Hello' : 'Hello, ' + ev.text;
  });

  field.addEventListener('editoraction', (ev) => {
    ev.preventDefault();
    activity.hideSoftInput(field);
    field.clearFocus();
  });

  page.addView(field);
  page.addView(greeting);
  activity.setContentView(page);
});
```

## Hint text and color

```js
field.hint = 'Phone number';
field.hintTextColor = Color.parseColor('#999999');
```

When empty, `field.text` is `''`.

## Reading, writing, `input` events, and selection

`input` delegates directly to Android's `TextWatcher`: typing, assigning `field.text`, or modifying `field.inputType` (which natively resets the text buffer) synchronously dispatches [`InputEvent`](../api/input-event.md). If you do not want to react while configuring `inputType`, set `inputType` before attaching the `input` listener or ignore unchanged text in your handler:

```js
field.addEventListener('input', (e) => {
  console.log('Current text:', e.text);
});

field.text = 'hello world';
field.setSelection(1, 4); // selects 'ell'
console.log(field.selectionStart, field.selectionEnd); // 1 4
```

You can also read or assign `field.selection = { start: 2, end: 5 }`, or call `field.selectAll()`. Negative indices or `start > end` throw `RangeError`.

## Keyboard types and passwords

Combine [`InputType`](../api/input-type.md) flags:

```js
// Numeric input
field.inputType = InputType.TYPE_CLASS_NUMBER;

// Signed decimal number
field.inputType = InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL | InputType.TYPE_NUMBER_FLAG_SIGNED;

// Email address
field.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;

// Password field with visibility toggle
field.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
const toggle = new TextView(activity);
toggle.text = 'Show';
toggle.addEventListener('click', () => {
  const masked = (field.inputType & InputType.TYPE_TEXT_VARIATION_PASSWORD) !== 0;
  field.inputType = masked
    ? (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD)
    : (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
  toggle.text = masked ? 'Hide' : 'Show';
});
```

## IME action keys

```js
const search = new EditText(activity);
search.setSingleLine(true);
search.imeOptions = EditorInfo.IME_ACTION_SEARCH;
search.addEventListener('editoraction', (e) => {
  if (e.action === 'search') {
    e.preventDefault();
    activity.hideSoftInput(search);
    console.log('Search:', search.text);
  }
});
```

## Length limits and IME hint locales

```js
field.maxLength = 11;          // null removes the limit; negative throws RangeError
field.imeHintLocales = ['en-US', 'ja-JP'];
```

## Focus and soft keyboard control

```js
field.isFocusableInTouchMode = true;
field.requestFocus();
console.log(activity.currentFocus === field); // true

activity.showSoftInput(field);
activity.hideSoftInput(field);
field.clearFocus();
```

To use a custom keypad without opening the system keyboard, set `field.showSoftInputOnFocus = false` and optionally toggle `field.isCursorVisible`.

## See also

- [`EditText`](../api/edit-text.md)
- [`TextView`](../api/text-view.md)
- [`InputType`](../api/input-type.md)
- [`EditorInfo`](../api/editor-info.md)
- [`InputEvent`](../api/input-event.md)
- [`EditorActionEvent`](../api/editor-action-event.md)
- [Moving the UI with the keyboard](keyboard.md)
- [Displaying text](text.md)
