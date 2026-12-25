# Build a text field

This guide shows how to use [`EditText`](../api/edit-text.md) to let the user enter text: setting the look and the hint, reading and writing the content, responding to input, choosing the keyboard type, handling the action key on the keyboard, building a form, restricting input, and taking focus and hiding the keyboard from code. The details of each property, method, and event are on the reference pages of [`EditText`](../api/edit-text.md). For what to do when the keyboard covers the text field, see [Move the UI with the keyboard](keyboard.md).

## Recommended approach

- **Give the text field a background and padding.** A new text field has no background and padding of 0, so once it is in an activity you cannot tell where to tap.
- **Write `isMultiline = false` for a text field that needs only one line.** A text field is multiline by default, and pressing Enter inserts a line break.
- **Set `inputType` according to the content.** Use `'number'` for quantities and verification codes, `'password'` for passwords, and `'email'` for email addresses.
- **Handle the action key on the keyboard with `imeAction` and the `imeaction` event.** In a form, use `'next'` for the earlier text fields and `'done'` for the last one, and submit in `imeaction`.
- **Limit the length with `maxLength`, and filter characters with `beforeinput`.**
- **For a text field at the bottom of the activity, move it with the keyboard yourself.** By default the system only pushes the activity up until the line with the cursor is visible; see [Move the UI with the keyboard](keyboard.md).

## First example

Starting from a blank app, put a text field at the top of the activity. Each time the user types a character, the line of text below changes with it. Pressing the Done key on the keyboard hides the keyboard.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.paddingStart = 16;
  page.paddingEnd = 16;

  // 1. The look of the text field: a light gray fill, rounded corners, padding
  const box = new GradientDrawable();
  box.color = '#f2f3f5';
  box.cornerRadius = 8;

  const field = new EditText();
  field.hint = 'Enter your name';   // Hint shown when there is no content
  field.isMultiline = false;        // One line only; Enter does not insert a line break
  field.imeAction = 'done';         // The action key on the keyboard is Done
  field.textSize = 18;
  field.background = box;
  field.paddingStart = 12;
  field.paddingEnd = 12;
  field.paddingTop = 10;
  field.paddingBottom = 10;
  field.layout = { width: 'matchParent' };

  // 2. A line of text that shows what was entered
  const greeting = new TextView();
  greeting.text = 'Hello';
  greeting.layout = { margin: { top: 12 } };

  // 3. Update that line each time the user changes the content
  field.addEventListener('input', () => {
    greeting.text = field.text === '' ? 'Hello' : 'Hello, ' + field.text;
  });

  // 4. On Done, release focus and hide the keyboard
  field.addEventListener('imeaction', () => {
    field.blur();
    console.log('Entered: ' + field.text);
  });

  // 5. Put it into the activity, clear of the status bar
  page.addView(field);
  page.addView(greeting);
  activity.contentView = page;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top + 16;
  });
});
```

**Effect**

- Below the status bar is a light gray text field with rounded corners. It shows the hint "Enter your name", and the line below it reads "Hello".
- Tapping the text field gives it focus, and the keyboard slides up from the bottom of the screen.
- Each time a character is typed, the line below becomes "Hello, " followed by the content of the field. After the content is deleted, it goes back to "Hello".
- Pressing the Done key on the keyboard makes the text field lose focus and hides the keyboard, and the console prints `Entered: ` followed by the content of the field.

Every section below builds on this text field. To try a single section on its own, write this line first:

```js
const field = new EditText();
```

## What a new text field looks like

| What | When new |
| --- | --- |
| Content | The empty string |
| Hint | None |
| Background | None |
| Padding | 0 |
| Font size | 14 dp, same as `TextView` |
| Lines | Multiline; Enter inserts a line break |
| Focus | The user can take it by tapping |

With no background and padding of 0, you see only text and the cursor once it is in an activity. So first give it a background and padding:

```js
const box = new GradientDrawable();
box.color = '#f2f3f5';
box.cornerRadius = 8;
field.background = box;
field.paddingStart = 12;
field.paddingEnd = 12;
field.paddingTop = 10;
field.paddingBottom = 10;
```

**Effect**: The text field gets a light gray fill with 8 dp rounded corners, and the text sits 12 dp from the left and right edges and 10 dp from the top and bottom edges.

For borders, gradients, and so on, see [Set backgrounds, rounded corners, borders, and shadows](appearance.md).

## Show hint text

```js
field.hint = 'Enter your phone number';
field.hintTextColor = '#999999';
```

**Effect**: When the text field has no content, it shows "Enter your phone number" in gray, and the hint disappears when the user types.

The hint is not content: while the hint is showing, `field.text` is `''`. Write `null` to remove the hint. The default color of the hint is `'#00000099'`, black at 60% opacity.

## Read and write the content

```js
field.text = 'Alice';
const length = field.text.length;
field.selection = { start: length, end: length };
console.log(field.text);
```

**Effect**: The content of the text field becomes "Alice", the cursor is at the end, and the console prints `Alice`.

- `field.text` is all the content currently in the field. When there is no content it is `''`, not `null`.
- When the text field is in an activity, reading returns the content currently on the screen, including characters the user has just typed.
- After writing `text` from code, the cursor goes back to the start. To let the user keep typing at the end, write [`selection`](../api/edit-text/selection.md) again as above.
- Writing `text` from code does not fire `input` or `beforeinput`, and is not limited by `maxLength` or `inputType`.

## Do something after each input

```js
field.addEventListener('input', () => {
  console.log('Now: ' + field.text);
});
```

**Effect**: Each time the user types or deletes a character, the console prints one line with the current content.

The event object does not carry the content; read it from `field.text`. The listener runs after the content has changed, and what it reads is the content at the moment it runs. See [`input`](../api/edit-text/input-event.md).

## Single line only

```js
field.isMultiline = false;
```

**Effect**: Pressing Enter does not insert a line break and only fires `imeaction`. The content is shown on one line.

A new text field is multiline. When multiline, pressing Enter first fires `imeaction`, and if it is not canceled, a line break is inserted at the cursor. `isMultiline` has an effect only with text kinds of `inputType`; kinds such as numbers, phone numbers, and passwords are single-line whatever you write.

## Choose the keyboard type

```js
field.inputType = 'number';
```

**Effect**: Letters the user types do not go into the text field; only digits do.

The common ones:

| What is to be entered | `inputType` |
| --- | --- |
| An integer: a quantity, a verification code | `'number'` |
| A number with a decimal point: an amount of money | `'decimal'` |
| A phone number | `'phone'` |
| An email address | `'email'` |
| A URL | `'uri'` |
| A password | `'password'` |
| A numeric password | `'numberPassword'` |

For all 25 values, see [`inputType`](../api/edit-text/inputtype.md).

> **Note**: `inputType` governs only the characters the user types on the keyboard. `text` written from code goes in as it is: with `'number'`, writing `'a1b2'` makes the content `'a1b2'`.

## Make a password field

```js
field.hint = 'Password';
field.inputType = 'password';
```

**Effect**: Each character typed is displayed as a dot, and the text field has only one line. `field.text` reads the real content.

### Let the user reveal the plain text

```js
const toggle = new TextView();
toggle.text = 'Show';
toggle.addEventListener('click', () => {
  const hidden = field.inputType === 'password';
  field.inputType = hidden ? 'visiblePassword' : 'password';
  toggle.text = hidden ? 'Hide' : 'Show';
});
```

**Effect**: Once `toggle` is in an activity, one tap turns the dots in the field into real text and the text on `toggle` becomes "Hide"; another tap turns them back into dots.

## Turn off auto-capitalization, auto-correction, and suggestions

For content that is not natural language, such as account names and verification codes, the keyboard's automatic fixes get in the way.

```js
field.autoCapitalize = 'none';
field.isAutoCorrectEnabled = false;
field.isSuggestionsEnabled = false;
```

**Effect**: The keyboard does not capitalize automatically or correct automatically, and no suggestions appear above the keys. Whether the keyboard follows them is up to the input method the user has installed.

On a new text field, `autoCapitalize` is `'none'` and `isAutoCorrectEnabled` is `false`, so the first two lines write the defaults; `isSuggestionsEnabled` defaults to `true`. These three properties have an effect only with text kinds of `inputType`.

## The action key on the keyboard

The action key at the bottom right of the keyboard is determined by [`imeAction`](../api/edit-text/imeaction.md). When the user presses it, the text field fires [`imeaction`](../api/edit-text/imeaction-event.md).

```js
field.isMultiline = false;
field.imeAction = 'search';
field.addEventListener('imeaction', (e) => {
  e.preventDefault();
  field.blur();
  console.log('Search: ' + field.text);
});
```

**Effect**: The action key is Search. When the user presses it, the keyboard hides and the console prints `Search: ` followed by the content of the field.

When no listener calls `preventDefault()`, the system performs the default action of the key:

| `imeAction` | Default action |
| --- | --- |
| `'next'` | Focus moves to the next view that can take focus |
| `'done'` | The keyboard hides |
| `'search'`, `'go'`, `'send'` | Single-line text field: focus moves to the next view that can take focus |

So for a search field or a send field, call `preventDefault()` in the listener, do the search or send yourself, and then decide where focus goes.

The action key is meant to be used with single-line text fields: on a multiline text field, the default action of Enter is a line break.

## Build a form

Earlier text fields jump to the next one on Next, and the last one submits on Done:

```js
application.addEventListener('activitycreate', (e) => {
  const form = new LinearLayout();
  form.orientation = 'vertical';

  const account = new EditText();
  account.hint = 'Email';
  account.inputType = 'email';
  account.isMultiline = false;
  account.isSuggestionsEnabled = false;
  account.imeAction = 'next';

  const password = new EditText();
  password.hint = 'Password';
  password.inputType = 'password';
  password.imeAction = 'done';
  password.addEventListener('imeaction', (ev) => {
    ev.preventDefault();
    password.blur();
    console.log('Log in: ' + account.text);
  });

  form.addView(account);
  form.addView(password);
  e.activity.contentView = form;
});
```

**Effect**

- Pressing Next in the email field moves focus to the password field.
- Pressing Done in the password field hides the keyboard, and the console prints `Log in: ` followed by the email that was filled in.

`'email'` is a text kind and multiline by default, so you need to write `isMultiline = false`; `'password'` is single-line already.

## Limit the length

```js
field.maxLength = 11;
```

**Effect**: The user can type at most 11 characters, and nothing typed after that goes in. When several characters are entered at once and exceed the limit, the excess is cut off.

- Counted in UTF-16 code units, like the `length` of a JS string; characters such as emoji count as 2.
- `text` written from code is not truncated.
- Writing `null` means no limit.

## Allow only certain characters

In [`beforeinput`](../api/edit-text/beforeinput-event.md), check the text that is about to be entered, and call `preventDefault()` if it does not meet the requirements:

```js
field.addEventListener('beforeinput', (e) => {
  if (/[^0-9.]/.test(e.data)) {
    e.preventDefault();
  }
});
```

**Effect**: The user can type only digits and the decimal point; anything else does nothing. Deleting works as usual, because `e.data` is the empty string for a deletion.

- `beforeinput` fires on the spot before the content changes, so a blocked character is never shown first.
- `e.start` and `e.end` are the part to be replaced, and `e.data` is the text to put in its place. The content after the change is `field.text.slice(0, e.start) + e.data + field.text.slice(e.end)`.
- While the input method is composing text in the text field (`e.isComposing` is `true`), the event cannot be canceled. On a Pixel 6, Gboard does not compose pinyin in the text field, and puts the characters in all at once after they are picked.

## The cursor and selected text

```js
field.text = 'hello world';
field.selection = { start: 0, end: 5 };
const { start, end } = field.selection;
console.log(field.text.slice(start, end));
```

**Effect**: `hello` is selected, and the console prints `hello`.

- [`selection`](../api/edit-text/selection.md) is `{ start, end }`, indexes in UTF-16 code units. When `start` equals `end`, there is only a cursor.
- Writing an index beyond the content length changes it to the content length. A negative number, or `start` greater than `end`, throws `RangeError`.
- [`selectionchange`](../api/edit-text/selectionchange-event.md) fires when the cursor or selection changes, including when code writes `selection`:

```js
field.addEventListener('selectionchange', () => {
  console.log(field.selection.start, field.selection.end);
});
```

**Effect**: When the user moves the cursor or types, and after code writes `selection`, the console prints the new selection.

## Take focus and hide the keyboard from code

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  field.isMultiline = false;
  const edit = new TextView();
  edit.text = 'Edit';
  const done = new TextView();
  done.text = 'Done';

  edit.addEventListener('click', () => {
    field.focus();
  });
  done.addEventListener('click', () => {
    field.blur();
  });

  root.addView(field);
  root.addView(edit);
  root.addView(done);
  e.activity.contentView = root;
});
```

**Effect**: Tapping "Edit" makes the text field take focus and the keyboard slides up. Tapping "Done" makes the text field lose focus and the keyboard hides.

- [`focus()`](../api/view/focus.md) returns whether focus was taken. A text field can take focus by default.
- [`blur()`](../api/view/blur.md) releases focus; when the focus released is that of a text field, the keyboard hides.
- If the text field is not in an activity yet, both methods throw `InvalidStateError`.
- Read whether it has focus now from [`isFocused`](../api/view/isfocused.md); the [`focus`](../api/view/focus-event.md) and [`blur`](../api/view/blur-event.md) events fire when it changes.

### Tap blank space to hide the keyboard

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  field.hint = 'Notes';
  root.addView(field);
  root.addEventListener('click', () => {
    field.blur();
  });
  e.activity.contentView = root;
});
```

**Effect**: When the user taps blank space outside the text field, the text field loses focus and the keyboard hides.

## Do not show the keyboard on focus

When you replace the system keyboard with a number pad your app makes, turn off [`showSoftInputOnFocus`](../api/edit-text/showsoftinputonfocus.md):

```js
field.showSoftInputOnFocus = false;
const seven = new TextView();
seven.text = '7';
seven.addEventListener('click', () => {
  field.text = field.text + '7';
  const length = field.text.length;
  field.selection = { start: length, end: length };
});
```

**Effect**: When the text field takes focus, the system keyboard does not slide up. Tapping the "7" you made adds a 7 to the field, with the cursor at the end.

Writing `text` from code does not fire `input`. Whatever you need to do after the number pad changes the content, write it directly in the key's listener.

## Change the look on focus

```js
const box = new GradientDrawable();
box.color = '#f2f3f5';
box.cornerRadius = 8;
field.background = box;
field.addEventListener('focus', () => {
  box.strokeWidth = 2;
  box.strokeColor = '#3366cc';
});
field.addEventListener('blur', () => {
  box.strokeWidth = 0;
});
```

**Effect**: A 2 dp blue border appears around the text field when it takes focus, and disappears when it loses focus.

`focus` and `blur` do not fire on the spot of the focus change; listeners run after the current code has finished.

## See also

- [`EditText`](../api/edit-text.md): all properties and events
- [`BeforeInputEvent`](../api/before-input-event.md), [`ImeActionEvent`](../api/ime-action-event.md): the two event objects
- [`View`](../api/view.md): `focus()`, `blur()`, `focusable`
- [Move the UI with the keyboard](keyboard.md): keep the keyboard from covering the text field
- [Displaying text](text.md): font size, color, and typeface work the same on a text field
