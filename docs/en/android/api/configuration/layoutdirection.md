---
type: reference
native: "android.content.res.Configuration#getLayoutDirection"
---

# `Configuration`: `layoutDirection` property

The read-only **`layoutDirection`** property is the direction in which text and the interface are laid out, from which side to which, according to the user's language.

## Value

A string:

| Value | Meaning |
| --- | --- |
| `'ltr'` | Left to right, such as Chinese and English |
| `'rtl'` | Right to left, such as Arabic and Hebrew |

- Read-only. Assigning to it throws `TypeError`.
- On a Pixel 6 (Android 17, language set to Simplified Chinese) it is `'ltr'`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const rtl = e.activity.configuration.layoutDirection === 'rtl';
  console.log(rtl ? 'Put the back arrow on the right' : 'Put the back arrow on the left');
});
```

**Effect**: When the system language is Chinese it prints `Put the back arrow on the left`.

## Corresponding Android API

`Configuration.getLayoutDirection()`. Java uses integer constants: `View.LAYOUT_DIRECTION_LTR` is written `'ltr'` and `View.LAYOUT_DIRECTION_RTL` is written `'rtl'`.

## See also

- [`locales`](locales.md)
- [`Configuration`](../configuration.md)
