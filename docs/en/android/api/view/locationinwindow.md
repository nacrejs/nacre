---
type: reference
native: "android.view.View#getLocationInWindow"
---

# `View`: `locationInWindow` property

The read-only **`locationInWindow`** property is the position of the view's top-left corner in the activity's window, in [dp](../units.md). Use it when you want to place one view next to another and the two aren't in the same parent.

## Value

A frozen object `{ x, y }`, or `null`.

| Field | Meaning |
| --- | --- |
| `x` | How far the view's left edge is from the window's left edge, in dp |
| `y` | How far the view's top edge is from the window's top edge, in dp |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`. The object you read is frozen.
- `null` while the view is free; also `null` right after it is put into an activity and before it has been laid out. Listen for [`layoutchange`](layoutchange-event.md) and read it when the event arrives.
- With no transforms and no scrolling in the parent, it equals the parent's `locationInWindow` plus its own [`frame`](frame.md) `x` and `y`.
- Unlike `frame`, it takes into account the translation, scaling, and rotation of the view and its ancestors, and subtracts its ancestors' scroll positions: it is where the view is now drawn in the window.
- The origin of the coordinates is the window's top-left corner, with x increasing to the right and y downward. When the content extends under the status bar, the window's top-left corner is the screen's top-left corner.
- Every read asks the system once. There is no dedicated change event: when the view's own `frame` changes it dispatches `layoutchange`; when only an ancestor has moved and its position in the parent hasn't changed, it doesn't dispatch, so listen on the ancestor that moved.

## Examples

```js
const row = new LinearLayout();
const button = new TextView();
const menu = new LinearLayout();
const root = new FrameLayout();
menu.layout = { width: 'wrapContent', height: 'wrapContent' };
button.text = 'More';
row.addView(button);
root.addView(row);
root.addView(menu);
button.addEventListener('click', () => {
  const at = button.locationInWindow;
  const base = root.locationInWindow;
  const size = button.frame;
  if (at === null || base === null || size === null) return;
  menu.layout.margin = { start: at.x - base.x, top: at.y - base.y + size.height };
});
```

**Effect**: After `root` is put into an activity, tapping "More" moves `menu` right below the button, with its left edge aligned to the button. `root` is a `FrameLayout`, so `menu`'s margin is its distance from `root`'s top-left corner. Here `margin.start` is treated as the distance from the left, which only holds in left-to-right languages.

## Corresponding Android API

`View.getLocationInWindow(int[])`. Java fills the result into the array you pass in, in pixels; here an object is returned directly, in dp, and it is `null` before the first layout.

## See also

- [`locationOnScreen`](locationonscreen.md): the position on the screen
- [`frame`](frame.md): the position relative to the parent
- [Building dialogs and menus from views](../../guides/overlays.md): place a menu next to a button
