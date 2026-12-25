---
type: reference
native: "android.view.View#setOverScrollMode"
---

# `View`: `overScrollMode` property

The **`overScrollMode`** property decides whether there is an end-of-scroll effect when the user keeps pulling after scrolling to the end.

The end-of-scroll effect: from Android 12, the content is stretched along with the finger and springs back on release; on Android 11, a glow lights up on the edge that was reached.

## Value

One of the following strings:

| Value | Meaning |
| --- | --- |
| `'always'` | There is always an end-of-scroll effect |
| `'ifContentScrolls'` | Only when the content is longer than the view and can really scroll |
| `'never'` | No end-of-scroll effect |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'ifContentScrolls'`.

### Invalid values

Not one of the strings above: the value doesn't change, and the console prints a warning:

```
[Nacre] overScrollMode has no value "sometimes"; expected one of: always / ifContentScrolls / never, ignored
```

## Examples

```js
const scroller = new ScrollView();
scroller.overScrollMode = 'never';
```

**Effect**: After `scroller` is in an activity, pulling further after scrolling to the top or bottom doesn't stretch the content.

## Corresponding Android API

`View.setOverScrollMode(int)` and `getOverScrollMode()`. Java's constants are written as strings: `OVER_SCROLL_ALWAYS` is `'always'`, `OVER_SCROLL_IF_CONTENT_SCROLLS` is `'ifContentScrolls'`, and `OVER_SCROLL_NEVER` is `'never'`.

## See also

- [`ScrollView.topEdgeEffectColor`](../scroll-view/topedgeeffectcolor.md): the color of that glow on Android 11
- [Making a scrollable activity](../../guides/scrolling.md#removing-the-effect-at-the-ends)
- [Enums](../enums.md)
