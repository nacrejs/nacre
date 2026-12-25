---
type: reference
native: "android.view.View#setFadingEdgeLength"
---

# `View`: `fadingEdgeLength` property

The **`fadingEdgeLength`** property is the length of the fade, in [dp](../units.md): how far in from the edge the content starts to fade. The same length is used for top and bottom, and for left and right.

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `12`.
- It is converted to whole pixels when handed to the system: rounded, and at least 1 pixel unless it is 0. What you read back is still the number you wrote.
- It takes effect only when [`isVerticalFadingEdgeEnabled`](isverticalfadingedgeenabled.md) or [`isHorizontalFadingEdgeEnabled`](ishorizontalfadingedgeenabled.md) is `true`.

### Invalid values

- A negative number: throws `RangeError`, for example `fadingEdgeLength: expected a number not less than 0, got -1`.
- Not a finite number: throws `TypeError`, for example `fadingEdgeLength: expected a finite number, got "abc"`.

After a throw, the value doesn't change.

## Examples

```js
const scroller = new ScrollView();
scroller.isVerticalFadingEdgeEnabled = true;
scroller.fadingEdgeLength = 32;
```

**Effect**: After `scroller` is in an activity, the fade extends 32 dp in from the top and bottom edges.

## Corresponding Android API

`View.setFadingEdgeLength(int)`. In JS it is a readable and writable property that reads back the value you wrote. Java uses whole pixels; JS uses dp.

## See also

- [`isVerticalFadingEdgeEnabled`](isverticalfadingedgeenabled.md)
- [`isHorizontalFadingEdgeEnabled`](ishorizontalfadingedgeenabled.md)
