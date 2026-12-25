---
type: reference
native: "android.view.View#setNestedScrollingEnabled"
---

# `View`: `isNestedScrollingEnabled` property

The **`isNestedScrollingEnabled`** property decides whether the view takes part in nested scrolling.

Nested scrolling is when a scrollable view sits inside another scrollable view, and the inner and outer layers scroll together by the system's rules, sharing the distance of one drag.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- A written value is converted with `Boolean()`.

## Examples

```js
const scroller = new ScrollView();
scroller.isNestedScrollingEnabled = true;
console.log(scroller.isNestedScrollingEnabled);
```

**Result**: The console prints `true`.

## Corresponding Android API

`View.setNestedScrollingEnabled(boolean)` and `isNestedScrollingEnabled()`.

## See also

- [`ScrollView`](../scroll-view.md)
- [`disallowsParentIntercept`](disallowsparentintercept.md): keep the outer view from taking the finger away
