---
type: reference
native: "android.view.View#setScrollBarStyle"
---

# `View`: `scrollBarStyle` property

The **`scrollBarStyle`** property decides whether the scroll bar is drawn inside or outside the view's padding, and whether it overlays the content or makes room for itself.

Padding is the blank space between the view's edge and its content; see [`paddingTop`](paddingtop.md).

## Value

One of these strings:

| Value | Where it is drawn | Relation to the content |
| --- | --- | --- |
| `'insideOverlay'` | At the edge of the content area, separated from the view's edge by the padding | Overlays the content |
| `'insideInset'` | At the edge of the content area, separated from the view's edge by the padding | Makes room for the scroll bar |
| `'outsideOverlay'` | Against the view's edge, not separated by padding | Overlays the content |
| `'outsideInset'` | Against the view's edge, not separated by padding | Makes room for the scroll bar |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'insideOverlay'`.

### Invalid values

A string other than those above: the value doesn't change, and the console prints a warning:

```
[Nacre] scrollBarStyle has no value "floating"; expected one of: insideOverlay / insideInset / outsideOverlay / outsideInset, ignored
```

## Examples

```js
const scroller = new ScrollView();
scroller.paddingEnd = 16;
scroller.scrollBarStyle = 'outsideOverlay';
```

**Effect**: After `scroller` is put in an activity and its scroll bar is turned on, the scroll bar sits against the right edge of the view, not separated by the 16 dp of padding.

## Corresponding Android API

`View.setScrollBarStyle(int)` and `getScrollBarStyle()`. Java's constants are written as strings: `SCROLLBARS_INSIDE_OVERLAY` is `'insideOverlay'`, `SCROLLBARS_INSIDE_INSET` is `'insideInset'`, `SCROLLBARS_OUTSIDE_OVERLAY` is `'outsideOverlay'`, and `SCROLLBARS_OUTSIDE_INSET` is `'outsideInset'`.

## See also

- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [`scrollBarSize`](scrollbarsize.md)
- [Enums](../enums.md)
