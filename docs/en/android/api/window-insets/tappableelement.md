---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`: `tappableElement` property

The read-only **`tappableElement`** property is how much of each of the window's four edges is taken by the tappable things on the system bars. The buttons on the system bars (for example the back button of three-button navigation) are in this area, and a user who taps there taps the system, not the app.

## Value

An [`Insets`](../insets.md) whose four edges are in [dp](../units.md) and can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- All four edges are numbers not less than 0.
- `WindowInsets` is a snapshot, and a value you have obtained doesn't change. When the insets change, the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md).

Place buttons that sit at the edge of the screen and are meant to be tapped inside this area.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log('tappable system bars take the bottom', insets.tappableElement.bottom);
  });
});
```

**Result**: It prints how many dp the tappable things on the system bars take on the bottom edge.

## Corresponding Android API

`WindowInsets.getInsets(WindowInsets.Type.tappableElement())`. Java returns integer pixels; here the values are in dp.

## See also

- [`systemBars`](systembars.md): the edges the system bars take
- [`navigationBars`](navigationbars.md): the navigation bar
