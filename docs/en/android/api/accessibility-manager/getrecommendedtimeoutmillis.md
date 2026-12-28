---
type: reference
native: "android.view.accessibility.AccessibilityManager#getRecommendedTimeoutMillis"
---

# `AccessibilityManager`: `getRecommendedTimeoutMillis()` method

The **`getRecommendedTimeoutMillis()`** method returns how long a piece of interface that disappears by itself (a notice bar that collapses after a few seconds, playback controls that hide automatically) should stay on the screen. If the user has set "time to take action" in the accessibility settings, the returned duration is longer than the one you gave; if not, the duration you gave is returned unchanged.

## Syntax

```
getRecommendedTimeoutMillis(originalTimeout, uiContentFlags)
```

### Parameters

**`originalTimeout`**

How long you originally planned to keep it, in milliseconds, 0 to 2147483647. It is converted with `Number()` and then truncated toward zero; `'2500.9'` is treated as 2500.

**`uiContentFlags`**

What is in this piece of interface: an array, each item one of the names below. It can be an empty array.

| Name | Meaning |
| --- | --- |
| `'icons'` | Has icons |
| `'text'` | Has text |
| `'controls'` | Has controls the user can tap, such as buttons |

### Return value

An integer, in milliseconds: how long this piece of interface should stay.

- If the user hasn't set "time to take action", it returns `originalTimeout`.
- The system stores one duration for interface with controls and one for interface without. On a Pixel 6 (Android 17), with 30000 ms set for interface with controls and 60000 ms for interface without, passing 5000 gave: `['controls']` returns 30000; `['text']` and `['icons']` return 60000; `['text', 'controls']` returns 60000.

It is not a view method; it can be called at any time, with no need to wait for an activity.

### Exceptions

**`TypeError`**

- Too few arguments: `getRecommendedTimeoutMillis: 2 arguments required, but only 1 present`.
- `originalTimeout` doesn't convert to a finite number: `getRecommendedTimeoutMillis: originalTimeout: expected a finite number, got NaN`.
- `uiContentFlags` is not an array: `getRecommendedTimeoutMillis: uiContentFlags must be an array of content names, got "text"`.
- The array has an unrecognized name: `getRecommendedTimeoutMillis: invalid value "images"`.

**`RangeError`**

`originalTimeout` is less than 0 or greater than 2147483647: `getRecommendedTimeoutMillis: originalTimeout must be between 0 and 2147483647, got -1`.

## Examples

### How long to keep a notice bar

```js
const manager = application.accessibilityManager;
const ms = manager.getRecommendedTimeoutMillis(3000, ['text']);
console.log(ms);
setTimeout(() => {
  console.log('Collapse the notice bar');
}, ms);
```

**Result**: If the user hasn't set "time to take action", the console prints `3000`, and 3 seconds later prints `Collapse the notice bar`.

### Invalid values

```js
const manager = application.accessibilityManager;
try {
  // @ts-expect-error 'images' is not a content name
  manager.getRecommendedTimeoutMillis(3000, ['images']);
} catch (e) {
  console.log(e instanceof TypeError);
}
```

**Result**: The console prints `true`.

## Corresponding Android API

`AccessibilityManager.getRecommendedTimeoutMillis(int originalTimeout, int uiContentFlags)`. In Java, `uiContentFlags` is an integer made by OR-ing `FLAG_CONTENT_ICONS`, `FLAG_CONTENT_TEXT` and `FLAG_CONTENT_CONTROLS`; in JS it is an array of names: `FLAG_CONTENT_TEXT | FLAG_CONTENT_CONTROLS` is written `['text', 'controls']`.

## See also

- [`AccessibilityManager`](../accessibility-manager.md)
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#keep-self-dismissing-ui-on-screen-longer)
