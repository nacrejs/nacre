---
type: reference
native: android.text.style.ClickableSpan
---

# `ClickableSpan`

**`ClickableSpan`** marks a range of text inside [`SpannableStringBuilder`](spannable-string-builder.md) as clickable and dispatches [`click`](view/click-event.md) on itself when tapped inside a [`TextView`](text-view.md).

**Inheritance**: [`EventTarget`](event-target.md) → `ClickableSpan`

## Constructor

`new ClickableSpan(options?)`

- `options.color`: CSS color string, or `null` (defaults to `null`, using the system link color); invalid strings throw `TypeError`.
- `options.isUnderlineText`: Whether to underline the link; defaults to `true`.

## Instance properties

| Property | Description |
| --- | --- |
| `color` <small>read-only</small> | CSS color string or `null` |
| `isUnderlineText` <small>read-only</small> | Whether the link is underlined |

## Events

| Event | Description |
| --- | --- |
| `click` | Dispatched when the user taps this span inside an attached `TextView` |

## Corresponding Android API

`android.text.style.ClickableSpan` with `LinkMovementMethod`.
