---
type: reference
native: "android.view.View#setEnabled"
---

# `View`: `isEnabled` property

The **`isEnabled`** property says whether the view is usable. A view that isn't usable doesn't receive touch events and doesn't dispatch [`click`](click-event.md).

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- When it is `false` and the user taps this view, it doesn't receive touch events such as [`touchstart`](touchstart-event.md) and [`touchend`](touchend-event.md), and it doesn't dispatch `click`.
- To let the user see that it isn't usable, change its look at the same time, for example lower its [`alpha`](alpha.md).

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
const submit = new TextView();
submit.text = 'Submit';
submit.addEventListener('click', () => console.log('Submitted'));
submit.isEnabled = false;
console.log(submit.isEnabled);
```

**Effect**: The console prints `false`. After `submit` is put in an activity, tapping it doesn't print `Submitted`.

```js
const save = new TextView();
save.text = 'Save';
save.addEventListener('click', () => console.log('Saved'));
save.isEnabled = false;
save.alpha = 0.4;
// After the content is filled in
save.isEnabled = true;
save.alpha = 1;
```

**Effect**: After `save` is put in an activity, it is semi-transparent at first and tapping it prints nothing; after it is set back to `true` and made opaque again, tapping it prints `Saved`.

## Corresponding Android API

`View.setEnabled(boolean)` and `View.isEnabled()`, combined into one read-write property.

## See also

- [`isClickable`](isclickable.md)
- [`click` event](click-event.md)
- [Responding to touch and gestures](../../guides/touch.md#not-responding-to-taps-for-a-while)
