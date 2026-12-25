---
type: reference
native: "androidx.activity.OnBackPressedCallback#handleOnBackPressed"
---

# `Activity`: `back` event

The **`back`** event is dispatched when the user completes a back: the back key was pressed, or the back gesture was swiped through and released. It is dispatched only when the activity's [`handlesBack`](handlesback.md) is `true`.

## Syntax

```
activity.addEventListener('back', (event) => { })
```

## Event object

A plain [`Event`](../event.md), with no other fields. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

When `handlesBack` is `true`, the system doesn't go back; this event is dispatched instead, and the callback runs a little after the thing happened. The activity doesn't leave and the lifecycle doesn't change; what happens next is up to the callback.

| What the user did | Dispatched in order |
| --- | --- |
| Pressed the back key | [`backstart`](backstart-event.md), `back` |
| Swiped in from the screen edge, swiped through, and released | `backstart`, several [`backprogress`](backprogress-event.md), `back` |
| Swiped in from the screen edge, swiped back to the edge, and released | Starts with `backstart`, ends with [`backcancel`](backcancel-event.md), no `back` |

On Android 13 and earlier there are no `backstart`, `backprogress`, or `backcancel`; only `back` is dispatched.

When `handlesBack` is `false` it isn't dispatched, and the system goes back in its own way; see [`handlesBack`](handlesback.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @type {View[]} */
  const stack = [];
  const root = new FrameLayout();
  activity.contentView = root;

  /** @param {View} screen */
  const push = (screen) => {
    root.addView(screen);
    stack.push(screen);
    activity.handlesBack = stack.length > 1;
  };

  activity.addEventListener('back', () => {
    const top = stack.pop();
    if (top !== undefined) root.removeView(top);
    activity.handlesBack = stack.length > 1;
  });

  const home = new TextView();
  home.text = 'Home';
  home.paddingTop = 80;
  push(home);

  const detail = new TextView();
  detail.text = 'Details';
  detail.paddingTop = 80;
  detail.background = new ColorDrawable('#ffffff');
  push(detail);
});
```

**Effect**: The activity shows "Details". Pressing back removes "Details" and reveals "Home", and the app doesn't leave; pressing back again, `handlesBack` is already `false`, and the system goes back in its own way.

## Corresponding Android API

`OnBackPressedCallback.handleOnBackPressed()` of AndroidX. Whether the callback is enabled is `handlesBack`.

## See also

- [`handlesBack`](handlesback.md)
- [`backstart`](backstart-event.md), [`backprogress`](backprogress-event.md), [`backcancel`](backcancel-event.md)
- [Handle the back key and back gesture](../../guides/back.md)
