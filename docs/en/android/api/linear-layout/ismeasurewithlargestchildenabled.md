---
type: reference
native: "android.widget.LinearLayout#setMeasureWithLargestChildEnabled"
---

# `LinearLayout`: `isMeasureWithLargestChildEnabled` property

The **`isMeasureWithLargestChildEnabled`** property decides whether the children that have a `weight` are all sized by the largest of them. Use it for "several buttons of the same width, with the width decided by the text of the longest button".

## Value

A boolean.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `false`.
- The value you write is converted with `Boolean()`: `'yes'` is `true`. It doesn't throw.

Notes:

- When written as `true`, children whose [`layout.weight`](../view/layout.md#weight) is greater than 0 are all at least as large, along the layout direction, as the one with the largest content. Children whose `weight` is 0 are not affected.
- It only helps when the `LinearLayout` itself is `'wrapContent'` along the layout direction: there is then no remaining space to divide, `weight` itself has no effect, and this makes them the same size. When the `LinearLayout` has a fixed size along the layout direction, the remaining space is divided by `weight`.

## Examples

```js
const buttons = new LinearLayout();
buttons.isMeasureWithLargestChildEnabled = true;
buttons.layout = { width: 'wrapContent', height: 'wrapContent' };
for (const label of ['Yes', 'Maybe later', 'No']) {
  const b = new TextView();
  b.text = label;
  b.paddingStart = 12;
  b.paddingEnd = 12;
  b.layout = { width: 0, height: 'wrapContent', weight: 1 };
  buttons.addView(b);
}
console.log(buttons.isMeasureWithLargestChildEnabled);
```

**Effect**: The console prints `true`. After `buttons` is put into an activity, the three text buttons are the same width, all as wide as the "Maybe later" one.

## Corresponding Android API

`LinearLayout.setMeasureWithLargestChildEnabled(boolean)` and `isMeasureWithLargestChildEnabled()`.

## See also

- [`View`: `layout`](../view/layout.md#weight): a child's `weight`
- [`weightSum`](weightsum.md): the total number of weight shares
