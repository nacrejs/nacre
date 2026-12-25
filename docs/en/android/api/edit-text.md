---
type: reference
native: android.widget.EditText
status: partial
---

# `EditText`

**`EditText`** represents a text field where the user types text. When the user taps it, it takes focus, the keyboard slides up from the bottom of the screen, and the characters the user types go into its content.

`EditText` is a subclass of [`TextView`](text-view.md) and has all of `TextView`'s properties: font size, color, typeface, number of lines, and the other properties that control how text is displayed work the same as on `TextView`. What `EditText` adds is the input side: content and selection that the user can change, hint text, the kind of keyboard and its action key, and events before and after the content changes. `focus()`, `blur()`, and `focusable`, which take and release focus, are on [`View`](view.md), so every view has them.

The input method (IME) is the program in the system that handles typing. The keyboard that slides up from the bottom of the screen is its interface. Users can switch to another input method in the system settings, so what the keyboard looks like, and whether it follows certain settings, is up to the input method the user has installed.

**Inheritance**: `EventTarget` → [`View`](view.md) → [`TextView`](text-view.md) → `EditText`

To build a text field, handle the action key, and restrict input, see the guide [Build a text field](../guides/text-input.md). For what to do when the keyboard covers content, see [Move the UI with the keyboard](../guides/keyboard.md).

## Constructor

[`EditText()`](edit-text/constructor.md)

Creates a free `EditText` with empty content.

## Instance properties

`EditText` also inherits the properties of [`TextView`](text-view.md) and [`View`](view.md). The inherited properties most often used on text fields are `textSize`, `textColor`, `maxLines`, `background`, `layout`, the four paddings, the focus properties [`focusable`](view/focusable.md) and [`isFocused`](view/isfocused.md), [`selectAllOnFocus`](text-view/selectallonfocus.md) for selecting everything on focus, and the look of the cursor and selection handles, [`textCursorDrawable`](text-view/textcursordrawable.md) and [`textSelectHandle`](text-view/textselecthandle.md).

Content:

| Property | Description |
| --- | --- |
| [`text`](edit-text/text.md) | The content of the text field, which the user can change |
| [`selection`](edit-text/selection.md) | The selected range, or the position of the cursor, which the user can change |
| [`maxLength`](edit-text/maxlength.md) | How many characters the user can enter at most |

Hint:

| Property | Description |
| --- | --- |
| [`hint`](edit-text/hint.md) | The hint text shown when there is no content |
| [`hintTextColor`](edit-text/hinttextcolor.md) | The color of the hint text |

Keyboard:

| Property | Description |
| --- | --- |
| [`inputType`](edit-text/inputtype.md) | The kind of input: plain text, a number, a phone number, a password... |
| [`isMultiline`](edit-text/ismultiline.md) | Whether multiple lines can be entered |
| [`autoCapitalize`](edit-text/autocapitalize.md) | Which letters the keyboard capitalizes automatically |
| [`isAutoCorrectEnabled`](edit-text/isautocorrectenabled.md) | Whether the keyboard corrects spelling automatically |
| [`isSuggestionsEnabled`](edit-text/issuggestionsenabled.md) | Whether the keyboard shows suggestions |
| [`imeAction`](edit-text/imeaction.md) | The action key on the keyboard: search, next, done... |
| [`imeHintLocales`](edit-text/imehintlocales.md) | The languages the keyboard should offer for this text field |
| [`showSoftInputOnFocus`](edit-text/showsoftinputonfocus.md) | Whether the keyboard slides up when the field takes focus |

Cursor:

| Property | Description |
| --- | --- |
| [`isCursorVisible`](edit-text/iscursorvisible.md) | Whether the cursor is shown |

## Instance methods

`EditText` has no methods of its own. Use the methods inherited from [`View`](view.md) to take and release focus:

| Method | Description |
| --- | --- |
| [`focus()`](view/focus.md) | Takes focus and shows the keyboard |
| [`blur()`](view/blur.md) | Releases focus and hides the keyboard |

## Events

| Event | When it fires |
| --- | --- |
| [`beforeinput`](edit-text/beforeinput-event.md) | The user is about to change the content, before the change. Cancelable |
| [`input`](edit-text/input-event.md) | After the user has changed the content |
| [`selectionchange`](edit-text/selectionchange-event.md) | The cursor moved, or the selected range changed |
| [`imeaction`](edit-text/imeaction-event.md) | The user pressed the action key on the keyboard, or the Enter key of a hardware keyboard. Cancelable |

Commonly used events inherited from [`View`](view.md):

| Event | When it fires |
| --- | --- |
| [`focus`](view/focus-event.md) | After the view takes focus |
| [`blur`](view/blur-event.md) | After the view loses focus |

## Focus and the keyboard

A text field receives the characters typed on the keyboard only when it has focus.

- When the user taps the text field, or code calls [`focus()`](view/focus.md), the text field takes focus. When [`showSoftInputOnFocus`](edit-text/showsoftinputonfocus.md) is `true` (the default), the keyboard slides up from the bottom of the screen.
- When code calls [`blur()`](view/blur.md), the text field releases focus and the keyboard hides.
- When the keyboard is up, it covers the lower part of the activity. When the activity has no scrollable container, the system by default pushes the whole activity up until the line with the cursor is visible. To keep the whole text field and the buttons below it visible, see [Move the UI with the keyboard](../guides/keyboard.md).

## Properties the user can change

The user can also change [`text`](edit-text/text.md) and [`selection`](edit-text/selection.md):

- When the text field is in an activity, reading them returns the content and selection currently on the screen.
- When it is removed from the activity, the content and selection at that moment stay in JS, and are set back as they were when it is put back into an activity.
- Writing `text` from code does not fire `beforeinput` or `input`, and after the write the cursor goes back to the start.

## Defaults that differ from other views

| Property | Default on a text field | Default on other views |
| --- | --- | --- |
| [`isClickable`](view/isclickable.md) | `true` | `false` |
| [`isLongClickable`](view/islongclickable.md) | `true` | `false` |
| [`focusable`](view/focusable.md) | `'focusableInTouchMode'`: the user can focus it by tapping | `'auto'` |
| [`isLocalePreferredLineHeightForMinimumUsed`](text-view/islocalepreferredlineheightforminimumused.md) (from Android 15) | `true` | `false` (on `TextView`) |

A text field is created with no background and with padding of 0. How it looks in an activity is determined by `background` and the four paddings.

## Examples

### A text field in an activity

Starting from a blank app, put a text field at the top of the activity. Each time the user types a character, the line of text below changes with it. Pressing the Done key on the keyboard hides the keyboard.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 16;
  root.paddingEnd = 16;

  const box = new GradientDrawable();
  box.color = '#f2f3f5';
  box.cornerRadius = 8;

  const field = new EditText();
  field.hint = 'Enter your name';
  field.isMultiline = false;
  field.imeAction = 'done';
  field.textSize = 18;
  field.background = box;
  field.paddingStart = 12;
  field.paddingEnd = 12;
  field.paddingTop = 10;
  field.paddingBottom = 10;
  field.layout = { width: 'matchParent' };

  const greeting = new TextView();
  greeting.text = 'Hello';
  greeting.layout = { margin: { top: 12 } };

  field.addEventListener('input', () => {
    greeting.text = field.text === '' ? 'Hello' : 'Hello, ' + field.text;
  });
  field.addEventListener('imeaction', () => {
    field.blur();
  });

  root.addView(field);
  root.addView(greeting);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
  });
});
```

**Effect**

- Below the status bar is a light gray text field with rounded corners. It shows the hint "Enter your name", and the line below it reads "Hello".
- Tapping the text field gives it focus, and the keyboard slides up from the bottom of the screen.
- Each time a character is typed, the line below becomes "Hello, " followed by the content of the field.
- Pressing the Done key on the keyboard makes the text field lose focus and hides the keyboard.

### Digits only, at most 6

```js
const code = new EditText();
code.hint = 'Verification code';
code.inputType = 'number';
code.maxLength = 6;
```

**Effect**: Once it is in an activity, letters the user types do not enter the text field, and nothing typed after the 6th digit goes in.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new EditText(context)` | `new EditText()` |
| `et.getText().toString()` | `et.text` |
| `et.setHint("Name")` | `et.hint = 'Name'` |
| `et.setSelection(0, 5)` | `et.selection = { start: 0, end: 5 }` |
| `et.setInputType(InputType.TYPE_CLASS_NUMBER)` | `et.inputType = 'number'` |
| `et.setInputType(TYPE_CLASS_TEXT \| TYPE_TEXT_FLAG_MULTI_LINE)` | `et.inputType = 'text'; et.isMultiline = true` |
| `et.setImeOptions(EditorInfo.IME_ACTION_SEARCH)` | `et.imeAction = 'search'` |
| `et.setImeHintLocales(LocaleList.forLanguageTags("fr-FR"))` | `et.imeHintLocales = ['fr-FR']` |
| `et.setFilters(new InputFilter[] { new InputFilter.LengthFilter(6) })` | `et.maxLength = 6` |
| `et.addTextChangedListener(watcher)` | `et.addEventListener('input', …)` |
| `et.setOnEditorActionListener(listener)` | `et.addEventListener('imeaction', …)` |
| `et.requestFocus()` | `et.focus()` |
| `et.clearFocus()` | `et.blur()` |

## See also

- [Build a text field](../guides/text-input.md): appearance, forms, the action key, restricting input
- [Move the UI with the keyboard](../guides/keyboard.md): keeping the keyboard from covering content
- [`TextView`](text-view.md): the properties that control how text is displayed
- [`BeforeInputEvent`](before-input-event.md), [`ImeActionEvent`](ime-action-event.md): the two event objects
