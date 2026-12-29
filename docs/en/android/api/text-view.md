---
type: reference
native: android.widget.TextView
---

# `TextView`

**`TextView`** displays plain text or styled [`SpannableStringBuilder`](spannable-string-builder.md) text on screen. Length properties and methods (`textSize`, `lineHeight`, shadow metrics, width limits) are in native pixels (px); to specify another Android `TypedValue` unit (such as dp or sp), use [`setTextSize(unit, size)`](#instance-methods).

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → `TextView`

Subclass: [`EditText`](edit-text.md).

See [Displaying text](../guides/text.md) for layout, styling, and rich text examples.

## Constructor

```js
new TextView(activity)
```

- `activity`: an [`Activity`](activity.md) instance.

## Instance properties

Also inherits [`View`](view.md) properties (such as `textAlignment`, `layoutParams`, `background`, and padding). Properties marked "Android 13+" are only present on Android 13 and newer; check `'lineBreakStyle' in tv` before accessing them.

Content, font, and sizing:

| Property | Description |
| --- | --- |
| `text` | Displayed text; accepts a string or [`SpannableStringBuilder`](spannable-string-builder.md) (reads back as a string) |
| `hint` | Hint text shown when empty |
| `typeface` | [`Typeface`](typeface.md) or `null` |
| `textSize` | Text size in px (negative throws `RangeError`) |
| `textScaleX` | Horizontal text scale factor (default `1`) |
| `fontVariationSettings` | Variable font axis string or `null` |
| `fontFeatureSettings` | OpenType font feature string or `null` |
| `autoSize` | Auto-size config `{ min, max, step }`, `{ sizes }` (in px), or `null`; invalid ranges throw `RangeError` |
| `textLocales` | Frozen array of BCP 47 language tags or `null` (empty array throws `RangeError`) |

Color and decoration:

| Property | Description |
| --- | --- |
| `textColor` | Text color (32-bit ARGB integer; see [`Color`](color.md)) |
| `hintTextColor` | Hint text color (32-bit ARGB integer) |
| `linkTextColor` | Link color (32-bit ARGB integer) |
| `textShadow` <small>read-only</small> | Frozen `{ radius, dx, dy, color }` object (lengths in px, `color` as 32-bit ARGB integer) |
| `linksClickable` | Whether links are clickable |
| `autoLinkMask` | Auto-link detection bitmask |

Lines, alignment, and wrapping:

| Property | Description |
| --- | --- |
| `gravity` | Content alignment bitmask (using `Gravity` constants) |
| `letterSpacing` | Letter spacing in em |
| `lineHeight` | Line height in px (negative throws `RangeError`) |
| `lineSpacingExtra` <small>read-only</small> | Extra line spacing in px |
| `lineSpacingMultiplier` <small>read-only</small> | Line spacing multiplier |
| `includeFontPadding` | Whether to include extra font padding |
| `compoundDrawablePadding` | Padding between compound drawables and text in px |
| `maxLines` | Maximum number of lines |
| `minLines` | Minimum number of lines |
| `minEms` / `maxEms` | Minimum / maximum width in `em` units |
| `minWidth` / `maxWidth` | Minimum / maximum width in px |
| `ellipsize` | Ellipsize mode: `'end'`, `'marquee'`, `'middle'`, `'start'` |
| `marqueeRepeatLimit` | Marquee repeat count (`-1` for infinite) |
| `breakStrategy` | Line break strategy: `'simple'`, `'highQuality'`, `'balanced'` |
| `hyphenationFrequency` | Hyphenation frequency: `'none'`, `'normal'`, `'full'`, `'normalFast'` (Android 13+), `'fullFast'` (Android 13+) |
| `justificationMode` | Justification mode: `'none'`, `'interWord'`, `'interCharacter'` (Android 15+) |
| `lineBreakStyle` | Line break strictness: `'none'`, `'loose'`, `'normal'`, `'strict'` (Android 13+); `'noBreak'`, `'auto'` (Android 15+) |
| `lineBreakWordStyle` | Word-level break style: `'none'`, `'phrase'` (Android 13+); `'auto'` (Android 15+) |
| `isElegantTextHeight` | Whether elegant text height is enabled |
| `isFallbackLineSpacing` | Whether fallback font line spacing is enabled |
| `lineCount` <small>read-only</small> | Number of laid-out lines |
| `baseline` <small>read-only</small> | First line baseline offset from top in px |

Input, selection, and handles:

| Property | Description |
| --- | --- |
| `inputType` | Input type bitmask (see [`InputType`](input-type.md)) |
| `imeOptions` | IME options bitmask (see [`EditorInfo`](editor-info.md)) |
| `selectionStart` <small>read-only</small> | Selection start index |
| `selectionEnd` <small>read-only</small> | Selection end index |
| `selectAllOnFocus` | Whether to select all text when focused |
| `isCursorVisible` | Whether the cursor is visible |
| `showSoftInputOnFocus` | Whether soft input opens automatically on focus |
| `textCursorDrawable` | Cursor [`Drawable`](drawable.md) or `null` |
| `textSelectHandle` | Selection handle [`Drawable`](drawable.md) or `null` |
| `textSelectHandleLeft` | Left selection handle [`Drawable`](drawable.md) or `null` |
| `textSelectHandleRight` | Right selection handle [`Drawable`](drawable.md) or `null` |

## Instance methods

Also inherits [`View`](view.md) methods.

| Method | Description |
| --- | --- |
| `setSpannableText(text)` | Sets a [`SpannableStringBuilder`](spannable-string-builder.md) |
| `setTextColor(color)` | Sets text color (32-bit ARGB integer) |
| `setHintTextColor(color)` | Sets hint text color (32-bit ARGB integer) |
| `setLinkTextColor(color)` | Sets link text color (32-bit ARGB integer) |
| `setTextSize(unit, size)` | Sets text size using an Android `TypedValue` unit (`0` = px, `1` = dp, `2` = sp) |
| `setLineSpacing(add, mult)` | Sets extra line spacing (px) and multiplier |
| `setLines(lines)` / `setMinLines(minLines)` | Sets exact lines / minimum lines |
| `setSingleLine(singleLine)` | Sets single-line mode |
| `setAllCaps(allCaps)` | Transforms text to all caps |
| `setEms(ems)` | Sets both `minEms` and `maxEms` |
| `setShadowLayer(radius, dx, dy, color)` | Sets text shadow (`radius`, `dx`, `dy` in px, `color` as 32-bit ARGB integer; negative `radius` throws `RangeError`) |
| `clearShadowLayer()` | Clears the text shadow |

## Events

Also inherits [`View`](view.md) events (such as `click`, `layout`, `focus`, `blur`).

| Event | Event class | When dispatched |
| --- | --- | --- |
| `input` | [`InputEvent`](input-event.md) | Dispatched **synchronously** after text changes (not cancelable) |
| `editoraction` | [`EditorActionEvent`](editor-action-event.md) | Dispatched **synchronously** when an IME action key is pressed; call `event.preventDefault()` to handle it |

## Examples

```js
const tv = new TextView(activity);
tv.textAlignment = 'center';
tv.typeface = Typeface.create(Typeface.SERIF, { weight: 700, italic: true });
tv.textSize = 48;
tv.textColor = Color.BLUE;
tv.autoSize = { min: 16, max: 40, step: 4 };
```

## Corresponding Android API

`android.widget.TextView`.

## See also

- [`EditText`](edit-text.md)
- [`Typeface`](typeface.md)
- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`Color`](color.md)
- [Displaying text](../guides/text.md)
