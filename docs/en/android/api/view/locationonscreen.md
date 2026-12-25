---
type: reference
native: "android.view.View#getLocationOnScreen"
---

# `View`: `locationOnScreen` property

The read-only **`locationOnScreen`** property is the position of the view's top-left corner on the screen, in [dp](../units.md).

## Value

A frozen object `{ x, y }`, or `null`.

| Field | Meaning |
| --- | --- |
| `x` | How far the view's left edge is from the screen's left edge, in dp |
| `y` | How far the view's top edge is from the screen's top edge, in dp |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`. The object you read is frozen.
- `null` while the view is free; also `null` right after it is put into an activity and before it has been laid out.
- When the activity's window fills the whole screen (how an app normally looks), it equals [`locationInWindow`](locationinwindow.md). When the window doesn't start at the screen's top-left corner (split screen, a small window), the two differ by the window's position.
- Every read asks the system once. There is no dedicated change event; see [`locationInWindow`](locationinwindow.md).

To place views within one activity, use `locationInWindow`: an overlay and a button are in the same window, so their window coordinates can be compared directly. Use `locationOnScreen` when you need to compare with the screen itself (to tell whether a view is in the lower half of the screen, for example).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const tag = new TextView();
  tag.text = 'Here';
  tag.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['end', 'bottom'] };
  root.addView(tag);
  e.activity.contentView = root;
  tag.addEventListener('layoutchange', () => {
    const s = tag.locationOnScreen;
    const w = tag.locationInWindow;
    if (s === null || w === null) return;
    console.log(s.x === w.x && s.y === w.y);
  });
});
```

**Result**: After `tag` is laid out, the console prints `true`: the activity's window fills the screen, so screen coordinates and window coordinates are the same.

## Corresponding Android API

`View.getLocationOnScreen(int[])`. Java fills the result into the array you pass in, in pixels; here an object is returned directly, in dp, and it is `null` before the first layout.

## See also

- [`locationInWindow`](locationinwindow.md): the position in the window
- [`frame`](frame.md): the position relative to the parent
