---
type: reference
native: "android.view.View#addOnLayoutChangeListener"
---

# `View`: `layoutchange` event

The **`layoutchange`** event is dispatched when, after the system lays out, the view's position or size in its parent has changed. Read the new position and size from [`frame`](frame.md).

## Syntax

```
view.addEventListener('layoutchange', (event) => { })
```

## Event object

A plain `Event`, with no fields besides `type` and `target`: no position, and no position from before the change. `target` is the view you added the listener to.

It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- After the system finishes a layout, when the view's four edges (relative to the parent) differ from last time. After a layout, the runtime dispatches on the next turn.
- The first layout counts too: if you add the listener before putting the view into an activity, you receive the first one after it is put in and laid out. A listener added only after the view is in an activity has to wait for the next change.
- When a layout happened but the view neither moved nor changed size, it isn't dispatched. When only the parent moved and the view's position in the parent didn't change, it isn't dispatched either.
- When the [`layout`](layout.md) of the view or another view is changed while in an activity, the system lays out again, and every view that moved receives it.
- Transforms such as translation, scaling, and rotation don't change the laid-out position, so they don't dispatch.
- It is dispatched when the activity's density changes (the user changed the display size): the dp you wrote don't change, but the laid-out pixels do.
- You can add the listener while the view is free, and it starts receiving once the view is put into an activity; if it is taken off and put back, the listener is still there.

Changing `layout` inside the listener is fine; you only receive it again if the view moves again after the change; once the change makes the position stop changing, the events stop.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const panel = new View();
  panel.layout = { width: 'matchParent', height: 200, gravity: ['bottom'] };
  panel.addEventListener('layoutchange', (event) => {
    const f = panel.frame;
    if (f === null) return;
    console.log(event.target === panel, f.y, f.width);
  });
  root.addView(panel);
  e.activity.contentView = root;
});
```

**Result**: After the first layout, the console prints `true`, followed by `panel`'s distance from the top edge of the activity and the activity's width, in dp. When rotating the screen or split screen changes the activity's size, the new values are printed again.

```js
const square = new View();
square.layout = { width: 'matchParent', height: 0 };
square.addEventListener('layoutchange', () => {
  const f = square.frame;
  if (f === null || f.height === f.width) return;
  square.layout.height = f.width;
});
```

**Effect**: After `square` is put into a vertical `LinearLayout`, its height follows its width and it is a square. After the first layout the height is changed to the width, and laying out again produces a second event; width and height are equal by then, nothing is changed again, and the events stop.

## Corresponding Android API

`View.addOnLayoutChangeListener(View.OnLayoutChangeListener)`. Java's callback is called on every layout, with two sets of four edges (in pixels), old and new; here it is only dispatched when the four edges change, carries no data, and the position is read from `frame`.

## See also

- [`frame`](frame.md): the position and size after layout
- [`layout`](layout.md): how large the view is in its parent and where it is placed
- [How the runtime works](../how-it-works.md#events): the rules events share
