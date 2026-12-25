---
type: reference
native: "android.view.View#setFilterTouchesWhenObscured"
---

# `View`: `filterTouchesWhenObscured` property

The **`filterTouchesWhenObscured`** property says whether touches on this view are dropped while another window covers it. Another app can put a floating window over the screen, so that the user thinks they are tapping the floating window while actually tapping the button underneath. Turn it on for buttons such as payment and authorization, so they can't be tapped while covered.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `false`.
- `true`: when another visible window covers this view where the finger goes down, the touch is dropped: no touch events such as [`touchstart`](touchstart-event.md) are dispatched, and no [`click`](click-event.md) either.
- `false`: touches arrive as usual whether or not something covers the view.
- Only JS changes it, so there is no change event.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
const pay = new TextView();
pay.text = 'Confirm payment';
pay.filterTouchesWhenObscured = true;
pay.addEventListener('click', () => console.log('Pay'));
console.log(pay.filterTouchesWhenObscured);
```

**Effect**: The console prints `true`. After `pay` is put in an activity, tapping it normally prints `Pay`; while another app's floating window covers it, tapping the covered part prints nothing.

## Corresponding Android API

`View.setFilterTouchesWhenObscured(boolean)` and `getFilterTouchesWhenObscured()`, combined into one read-write property.

## See also

- [`isEnabled`](isenabled.md): stop responding to taps for a while
- [`click` event](click-event.md)
- [Responding to touch and gestures](../../guides/touch.md)
