---
type: reference
native: "android.content.res.Configuration#orientation"
---

# `Configuration`: `orientation` property

The read-only **`orientation`** property is the screen orientation: portrait or landscape.

## Value

A string or `null`:

| Value | Meaning |
| --- | --- |
| `'portrait'` | Portrait |
| `'landscape'` | Landscape |
| `null` | The system doesn't give an orientation |

- Read-only. Assigning to it throws `TypeError`.
- It is the value at the moment you read [`activity.configuration`](../activity/configuration.md). After the screen rotates, [`configurationchange`](../activity/configurationchange-event.md) is dispatched on the activity, and you get the new orientation only by reading `activity.configuration` again.
- On a Pixel 6 (Android 17) held in portrait it is `'portrait'`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('configurationchange', () => {
    console.log('Orientation', activity.configuration.orientation);
  });
});
```

**Effect**: When you turn the phone sideways it prints `Orientation landscape`.

## Corresponding Android API

`Configuration.orientation`. Java uses integer constants: `ORIENTATION_PORTRAIT` is written `'portrait'`, `ORIENTATION_LANDSCAPE` is written `'landscape'`, and `ORIENTATION_UNDEFINED` is written `null`.

## See also

- [`screenWidth`](screenwidth.md), [`screenHeight`](screenheight.md)
- [`Configuration`](../configuration.md)
