---
type: reference
native: "android.view.View#measure"
---

# `View`: `measure()` method

The **`measure()`** method measures once how large the view needs to be under the given conditions, and returns the measured width and height, in [dp](../units.md). It doesn't change the view's laid-out position and size.

## Syntax

```
measure()
measure({ width, maxWidth, height, maxHeight })
```

### Parameters

**`options`** optional

An object that gives one condition each for the width and the height. When the whole thing is not given, or is `null` or `undefined`, neither width nor height is limited.

| Member | Meaning |
| --- | --- |
| `width` | The width is exactly this many dp |
| `maxWidth` | The width is at most this many dp, and the view decides how wide it needs to be |
| `height` | The height is exactly this many dp |
| `maxHeight` | The height is at most this many dp, and the view decides how high it needs to be |

- In one direction you can give only one of `width` and `maxWidth`, and likewise `height` and `maxHeight`.
- When neither is given in a direction, that direction is unlimited, and the view gets as much as it wants.
- A member whose value is `null` or `undefined` is treated as not given. Other values are converted with `Number()`: `'64'` is 64.
- A value can't be negative; 0 is allowed.

### Return value

A frozen object `{ width, height }`, in dp. Returns `null` while the view is free.

### Exceptions

Parameters are checked even while the view is free.

**`TypeError`**

- `options` is not an object, nor `null` / `undefined`: `Failed to execute 'measure' on 'View': parameter 1 is not of type 'object'.`
- Both were given in one direction: `Failed to execute 'measure' on 'View': give width or maxWidth, not both`.
- A value can't be converted to a finite number: `measure: maxHeight: expected a finite number, got NaN`.

**`RangeError`**

- A value is negative: `measure: height: -1 is negative`.

## Description

The measured size is decided by the view itself, and differs between kinds of views:

- A plain `View` has no content. When unlimited it measures to its minimum size ([`minimumWidth`](minimumwidth.md), [`minimumHeight`](minimumheight.md)), and when given an upper limit it measures to the limit.
- When `width` / `height` is given, it measures to exactly that, and the minimum size has no effect.
- [`TextView`](../text-view.md) measures by its text: when `maxWidth` is given, the text wraps within that width, and the measured height is the height after wrapping.
- A container measures by its children, and the children's [`layout`](layout.md) takes effect as usual.

`measure()` only asks once and doesn't change the layout: the view's laid-out [`frame`](frame.md) doesn't change, and the next layout still follows its `layout`.

To know how large a view actually is after layout, read `frame`; to know how large it needs to be before putting it in (to decide whether an overlay pops up or down, for example), use `measure()`. The view has to be put into an activity before it can be measured.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const probe = new View();
  probe.minimumWidth = 40;
  probe.minimumHeight = 24;
  probe.layout = { width: 48, height: 48 };
  root.addView(probe);
  e.activity.contentView = root;
  const free = probe.measure();
  const exact = probe.measure({ width: 64, height: 16 });
  const capped = probe.measure({ maxWidth: 32, maxHeight: 200 });
  if (free === null || exact === null || capped === null) return;
  console.log(free.width, free.height);
  console.log(exact.width, exact.height);
  console.log(capped.width, capped.height);
});
```

**Result**: The console prints `40 24` (unlimited: the minimum size), `64 16` (exactly that size), and `32 200` (a plain view takes the whole upper limit). After layout, `probe.frame`'s width and height are still `48` and `48`.

```js
const note = new TextView();
note.text = 'A fairly long note that wraps onto several lines when it does not fit on one line.';
try {
  // @ts-expect-error The type check requires an object
  note.measure(5);
} catch (err) {
  console.log(err instanceof TypeError);
}
console.log(note.measure({ maxWidth: 200 }));
```

**Result**: The console prints `true` first (the parameter is not an object), and then `null`: `note` hasn't been put into an activity yet, so it can't be measured.

## Corresponding Android API

`View.measure(int widthMeasureSpec, int heightMeasureSpec)`, plus `getMeasuredWidth()` and `getMeasuredHeight()` to read the result. Java uses `MeasureSpec` to encode a mode and a size into one integer: `width` / `height` is `EXACTLY`, `maxWidth` / `maxHeight` is `AT_MOST`, and not given is `UNSPECIFIED`. Here the measured size is returned directly, in dp. When Java calls `measure()` outside of layout, the parent's next layout may reuse this measurement; here it doesn't, and the next layout still follows the view's `layout`.

## See also

- [`frame`](frame.md): the actual position and size after layout
- [`minimumWidth`](minimumwidth.md), [`minimumHeight`](minimumheight.md): the minimum size
- [`layout`](layout.md): how large the view is in its parent
