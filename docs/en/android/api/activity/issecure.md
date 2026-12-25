---
type: reference
native: "android.view.WindowManager.LayoutParams#FLAG_SECURE"
---

# `Activity`: `isSecure` property

The **`isSecure`** property says whether the activity's window is a secure window. The content of a secure window doesn't appear in screenshots or screen recordings, and isn't shown on external displays the system considers insecure. Use it on activities that show passwords, verification codes, or card numbers.

## Value

A boolean.

- Readable: yes.
- Writable: yes.
- Default: `false`.
- `true`: in screenshots this window is black. It is also black in screen recordings, and the activity's thumbnail in the recent apps screen doesn't show the content either.
- `false`: screenshots and screen recordings show the window's content as usual.
- Only JS changes it, so there is no change event.
- After the activity is destroyed it can still be read and written, reading back the last value written, but it no longer has any effect.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `0`, `''`, or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.isSecure = true;
  console.log(activity.isSecure);
});
```

**Effect**

- The console prints `true`.
- A screenshot taken on this activity is black.

## Corresponding Android API

The window flag `WindowManager.LayoutParams.FLAG_SECURE`. Java turns it on with `getWindow().addFlags(FLAG_SECURE)`, turns it off with `clearFlags(FLAG_SECURE)`, and reads it from `getWindow().getAttributes().flags`; here it is one read-write boolean property on the activity.

## See also

- [`screenBrightness`](screenbrightness.md): the screen brightness while the activity is in the foreground
- [`Activity`](../activity.md)
