---
type: reference
native: "android.view.View#isFocused"
---

# `View`: `isFocused` property

The read-only **`isFocused`** property indicates whether the view has focus now.

## Value

A boolean, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free. It is also `null` after the view is removed from an activity.
- While in an activity: `true` if it has focus, `false` if not.
- Read right after [`focus()`](focus.md) returns `true`, it is `true`. Read right after [`blur()`](blur.md), it is `false`. After the user taps a text field and it takes focus, it is also `true`.
- It looks only at the view itself: when a child view inside a container has focus, the container reads `false`.
- [`focus`](focus-event.md) and [`blur`](blur-event.md) fire when it changes.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText();
  console.log(field.isFocused);
  e.activity.contentView = field;
  field.addEventListener('focus', () => {
    console.log(field.isFocused);
  });
});
```

**Result**: The console first prints `null` (it is not in an activity yet). After the user taps the text field, it prints `true`.

## Corresponding Android API

`View.isFocused()`.

## See also

- [`focus`](focus-event.md), [`blur`](blur-event.md): the events for taking and losing focus
- [`focus()`](focus.md), [`blur()`](blur.md)
