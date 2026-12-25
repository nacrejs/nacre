---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityDestroyed"
---

# `Application`: `activitydestroy` event

The **`activitydestroy`** event is dispatched when the system is about to destroy an activity. In the callback, the activity and its content can still be used.

## Syntax

```
application.addEventListener('activitydestroy', (event) => { })
```

## Event object

[`ActivityEvent`](../activity-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`activity`](../activity-event/activity.md) | [`Activity`](../activity.md) | The activity that is about to be destroyed |

`target` is `application`. `cancelable` is `false`, and `preventDefault()` has no effect: the activity is destroyed all the same.

## When it is dispatched

It is dispatched **immediately**, at the moment the system destroys the activity (the activity's `onDestroy`).

While the callback runs:

- The activity is still in [`application.activities`](activities.md).
- The activity's [`contentView`](../activity/contentview.md) is still the original content, and the content is still attached to this activity.

After the callback has finished:

- The activity is removed from `application.activities`.
- Its former content becomes a [free](../native-classes.md#a-view-is-created-free) view again: `activity` is `null`, the tree in JS doesn't change, and it can be put into another activity.
- The activity's `contentView` reads as `null`. Writing a view again throws a `DOMException` whose `name` is `InvalidStateError`.
- [`lifecycleState`](../activity/lifecyclestate.md) reads as `'destroyed'`, [`windowInsets`](../activity/windowinsets.md) reads as `null`, and [`configuration`](../activity/configuration.md) reads as the configuration at the moment of destruction.
- An [`animate()`](../view/animate.md) that is running in the content resolves to `false`.
- Subscribing to events on the activity again doesn't throw, but the events won't come.

Activity events that were already queued before the destruction are still delivered to the same activity object: when the user closes the activity with back, the activity's [`stop`](../activity/stop-event.md) arrives after `activitydestroy`, and by then `lifecycleState` is already `'destroyed'`.

An activity is destroyed in these cases:

- The user closes the activity with the back button or the back gesture, and the activity's [`handlesBack`](../activity/handlesback.md) is `false`. From Android 12, pressing back on the first activity of an app opened from the home screen sends the app to the background, and the activity isn't destroyed.
- When "Don't keep activities" is on in developer options, the activity is destroyed when you switch to another app.

When the system ends the whole process, JS no longer runs, so there is no such event. Save the data you need to keep in the activity's [`pause`](../activity/pause-event.md); don't wait until here.

## Examples

```js
application.addEventListener('activitydestroy', (e) => {
  const content = e.activity.contentView;
  console.log('About to be destroyed', content !== null, application.activities.includes(e.activity));
  setTimeout(() => {
    console.log('After destruction', e.activity.contentView, content === null ? null : content.activity);
  }, 0);
});
```

**Result**: When the activity is closed, the console first prints `About to be destroyed true true`, then `After destruction null null`.

## Corresponding Android API

`Application.ActivityLifecycleCallbacks.onActivityDestroyed()`. The cleanup a Java activity subclass does in `onDestroy()` is done in this event. The native views on the activity are released together with the activity, so you don't need to take them apart one by one.

## See also

- [`activitycreate`](activitycreate-event.md)
- [`ActivityEvent`](../activity-event.md)
- [`Activity`](../activity.md): what each member reads as after destruction
- [Handle activities and their lifecycle](../../guides/activities.md)
