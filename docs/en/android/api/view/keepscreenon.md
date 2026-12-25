---
type: reference
native: "android.view.View#setKeepScreenOn"
---

# `View`: `keepScreenOn` property

The **`keepScreenOn`** property says whether the screen can turn off by itself while this view is showing. Set it to `true` for activities the user watches without touching the screen, such as a video or turn-by-turn map navigation.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free, and takes effect once the view is in an activity.
- Default: `false`.
- When it is `true`, the screen doesn't turn off after the system's auto-lock time as long as this view is in an activity and that activity is showing in the foreground. Once the view is taken out of the activity, or the activity goes to the background, the screen turns off according to the system settings.
- Only JS changes it, so there is no change event.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const player = new FrameLayout();
  player.keepScreenOn = true;
  e.activity.contentView = player;
  console.log(player.keepScreenOn);
});
```

**Effect**

- The console prints `true`.
- While this activity is in the foreground, the screen doesn't turn off even if nobody touches it.

## Corresponding Android API

`View.setKeepScreenOn(boolean)` and `View.getKeepScreenOn()`, combined into one read-write property. The other way to do this in Java is adding `WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON` to the window; that isn't provided separately here: setting `keepScreenOn` to `true` on the activity's content view has the same effect.

## See also

- [`View`](../view.md)
- [`screenBrightness`](../activity/screenbrightness.md): the screen brightness while the activity is in the foreground
