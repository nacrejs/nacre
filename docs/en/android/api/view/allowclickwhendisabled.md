---
type: reference
native: "android.view.View#setAllowClickWhenDisabled"
---

# `View`: `allowClickWhenDisabled` property

The **`allowClickWhenDisabled`** property says whether the view can still be tapped while it is disabled ([`isEnabled`](isenabled.md) is `false`). It is often used for a button that can't submit yet but, when tapped, tells the user what is still missing.

> **Note**: This property exists only from Android 12. On Android 11 views have no `allowClickWhenDisabled`; check `'allowClickWhenDisabled' in View.prototype` before using it.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `false`.
- `true`: while `isEnabled` is `false`, tapping it still dispatches [`click`](click-event.md), and a long press still dispatches [`longclick`](longclick-event.md).
- `false`: tapping it while disabled dispatches no `click`.
- While the view is enabled, the two values make no difference.
- It doesn't change `isEnabled`: `isEnabled` still reads `false`.
- Only JS changes it, so there is no change event.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
const submit = new TextView();
submit.text = 'Submit';
submit.isEnabled = false;
if ('allowClickWhenDisabled' in View.prototype) {
  submit.allowClickWhenDisabled = true;
}
submit.addEventListener('click', () => {
  console.log(submit.isEnabled ? 'Submit' : 'Some required fields are empty');
});
```

**Effect**: After `submit` is put in an activity, tapping it on a phone with Android 12 or later prints `Some required fields are empty`. On Android 11 tapping it prints nothing.

## Corresponding Android API

`View.setAllowClickWhenDisabled(boolean)`.

## See also

- [`isEnabled`](isenabled.md): whether the view is enabled
- [`click` event](click-event.md)
- [Responding to touch and gestures](../../guides/touch.md#not-responding-to-taps-for-a-while)
