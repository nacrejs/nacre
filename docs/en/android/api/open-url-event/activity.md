---
type: reference
---

# `OpenURLEvent`: `activity` property

The read-only **`activity`** property is the activity that received the link. When you navigate to a certain screen by the link, change the UI on this activity.

## Value

An [`Activity`](../activity.md).

- Read-only. Assigning to it throws `TypeError`.
- When the app is open and already has an activity, it is that existing activity, the same object as `e.activity` in its `activitycreate`.
- When the link made the system create a new activity, it is this new activity. Its [`activitycreate`](../application/activitycreate-event.md) is dispatched before `openurl`, so the UI built in `activitycreate` is already there by then.

## Examples

```js
/** @type {WeakMap<Activity, TextView>} */
const titles = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = 'Home';
  title.paddingTop = 80;
  e.activity.contentView = title;
  titles.set(e.activity, title);
});

application.addEventListener('openurl', (e) => {
  const title = titles.get(e.activity);
  if (title === undefined) return;
  title.text = 'Opened ' + e.url;
});
```

**Effect**: When the app is opened by `myapp://orders/42`, the text on the activity changes from "Home" to "Opened myapp://orders/42".

## Corresponding Android API

The activity that received the `Intent`: the activity whose `getIntent()` it is when the activity is created, or the activity on which `onNewIntent(intent)` is called.

## See also

- [`OpenURLEvent`](../open-url-event.md)
- [`Activity`](../activity.md)
- [Handle links that open the app](../../guides/open-links.md)
