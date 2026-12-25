---
type: reference
native: "android.widget.FrameLayout#setMeasureAllChildren"
---

# `FrameLayout`: `measureAllChildren` property

The **`measureAllChildren`** property decides whether children whose [`visibility`](../view/visibility.md) is `'gone'` count when the `FrameLayout` works out its own size.

## Value

A boolean.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `false`; children that are `'gone'` don't count.
- The value you write is converted with `Boolean()`: `1` is `true`. It doesn't throw.

Notes:

- It only matters when the `FrameLayout`'s own width or height is `'wrapContent'`: its size is then decided by the children.
- When `false`, with several children shown in turn (one `'visible'` and the rest `'gone'`), the `FrameLayout`'s size follows the one being shown.
- When `true`, children that are `'gone'` count too, and the `FrameLayout` is always as large as the largest of them, so the content around it doesn't jump when you switch.
- A child that is `'gone'` counts toward the size but is still not shown.

## Examples

```js
const status = new FrameLayout();
status.layout = { width: 'wrapContent', height: 'wrapContent' };
status.measureAllChildren = true;
const loading = new TextView();
const done = new TextView();
loading.text = 'Loading, please wait';
done.text = 'Done';
done.visibility = 'gone';
status.addView(loading);
status.addView(done);
console.log(status.measureAllChildren);
```

**Effect**: The console prints `true`. After `status` is put into an activity, if you switch `loading` to `'gone'` and `done` to `'visible'`, `status` is still as wide as "Loading, please wait", and the content next to it doesn't move.

## Corresponding Android API

`FrameLayout.setMeasureAllChildren(boolean)` and `getMeasureAllChildren()`.

## See also

- [`View`: `visibility`](../view/visibility.md): `'gone'` and `'invisible'`
- [`FrameLayout`](../frame-layout.md): all members
