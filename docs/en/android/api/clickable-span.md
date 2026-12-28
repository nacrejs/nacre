---
type: reference
native: android.text.style.ClickableSpan
---

# `ClickableSpan`

**`ClickableSpan`** makes a range in [`SpannableStringBuilder`](spannable-string-builder.md) clickable. When the builder is set on a [`TextView`](text-view.md) and tapped by the user, a `click` event is dispatched on the `ClickableSpan` instance.

**Inheritance**: [`EventTarget`](event-target.md) → `ClickableSpan`

## Constructor

```js
new ClickableSpan(options?)
```

- `options.color`: 32-bit ARGB integer color or `null` (default `null`, using the text view link color).
- `options.isUnderlineText`: whether to draw an underline, default `true`.

## Instance properties

| Property | Description |
| --- | --- |
| `color` <small>read-only</small> | 32-bit ARGB integer color or `null` |
| `isUnderlineText` <small>read-only</small> | Whether an underline is drawn |

## Instance methods

Also inherits [`EventTarget`](event-target.md) methods.

| Method | Description |
| --- | --- |
| `addEventListener(type, callback, options?)` | Registers a `'click'` listener (supports `{ once }`) |
| `removeEventListener(type, callback)` | Removes a `'click'` listener |

## Events

| Event | Event class | When dispatched |
| --- | --- | --- |
| `click` | [`Event`](event.md) | When the user taps the linked text span |

## Examples

```js
const clickSpan = new ClickableSpan({ color: Color.BLUE, isUnderlineText: false });
clickSpan.addEventListener('click', () => {
  console.log('link clicked');
});
```

## Corresponding Android API

`android.text.style.ClickableSpan` with `android.text.method.LinkMovementMethod`.

## See also

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`TextView`](text-view.md)
- [`Color`](color.md)
