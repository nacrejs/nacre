---
type: reference
native: "android.app.Activity#onPause"
---

# `Activity`: `pause` event

The **`pause`** event is dispatched when the activity leaves the foreground.

## Syntax

```
activity.addEventListener('pause', (event) => { })
```

## Event object

A plain [`Event`](../event.md), with no other fields. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

Dispatched when the activity leaves the foreground; the callback runs a little after the thing happened.

| Situation | Dispatched in order |
| --- | --- |
| The user switches to another app, or the app opens another app (for example [`openURL()`](../application/openurl.md) opens a browser) | `pause`, `stop` |
| The activity is closed | `pause`, `stop`; [`activitydestroy`](../application/activitydestroy-event.md) on `application` comes before `stop` |
| The app is opened by a link while in the foreground | `pause`, `resume`; [`openurl`](../application/openurl-event.md) on `application` comes between the two |

- What you read from [`lifecycleState`](lifecyclestate.md) in the callback is the state at the moment you read it, which may already have moved on.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const input = new EditText();
  input.paddingTop = 80;
  activity.contentView = input;

  activity.addEventListener('pause', () => {
    application.storage.set('draft', input.text);
  });
});
```

**Effect**: When the user leaves this activity, the text in the input is saved to local storage.

## Corresponding Android API

`Activity.onPause()` and `Lifecycle.Event.ON_PAUSE` of AndroidX.

## See also

- [`resume`](resume-event.md): the reverse, the activity comes to the foreground
- [`stop`](stop-event.md)
- [`lifecycleState`](lifecyclestate.md)
- [Handle activities and their lifecycle](../../guides/activities.md)
