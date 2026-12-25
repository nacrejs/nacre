---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#smoothScrollToPosition"
---

# `RecyclerView`: `smoothScrollToPosition()` method

The **`smoothScrollToPosition()`** method makes the list scroll to an item with an animation.

## Syntax

```
smoothScrollToPosition(position)
```

### Parameters

**`position`**

The index in [`items`](items.md) of the item to scroll to, an integer. A fractional number is truncated toward zero.

### Return value

None (`undefined`).

### Exceptions

The parameters are checked first, and then whether the list is in an activity.

**`TypeError`**

- No argument was passed: `Failed to execute 'smoothScrollToPosition': 1 argument required, but only 0 present.`
- `position` isn't a finite number: for example `smoothScrollToPosition: expected a finite number, got "x"`.

**`RangeError`**

`position` isn't within the range of `items`: for example `Failed to execute 'smoothScrollToPosition' on 'RecyclerView': position 5 is out of range [0, 2]`.

**`DOMException`**

`InvalidStateError`: when the list is free, `Failed to execute 'smoothScrollToPosition': the view is not attached to an activity`.

## Description

- The list scrolls toward that item, and once the item comes into view it decelerates and aligns, and when it stops the item is fully visible. When the item is above, it stops at the start of the list.
- While it scrolls, [`scrollState`](scrollstate.md) is `'settling'`, and after it stops it is `'idle'`, with [`scrollstatechange`](scrollstatechange-event.md) dispatched once for each.
- Pressing and holding the list with a finger midway, or calling [`stopScroll()`](stopscroll.md), stops the scroll.
- To get there directly without animation, use [`scrollToPosition()`](scrolltoposition.md).

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 50 }, (_, i) => 'row' + i);
list.addEventListener('scrollstatechange', () => {
  console.log(list.scrollState);
});

const jump = new TextView();
jump.text = 'Show item 10';
jump.addEventListener('click', () => list.smoothScrollToPosition(10));
```

**Effect**: After the list and `jump` are put in an activity, tapping "Show item 10" makes the list scroll until item 10 is fully visible; the console prints `settling` and `idle` in turn.

## Corresponding Android API

`RecyclerView.smoothScrollToPosition(int)`.

## See also

- [`scrollToPosition()`](scrolltoposition.md): jump directly, without animation
- [`smoothScrollBy()`](smoothscrollby.md): scroll a distance with an animation
