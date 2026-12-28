---
type: reference
native: android.content.Intent
status: partial
---

# `OpenURLEvent`

**`OpenURLEvent`** is the event object for [`application`](application.md)'s `openurl` event, dispatched when a URL opens the app and carrying [`url`](#instance-properties) and [`activity`](#instance-properties).

**Inheritance**: [`Event`](event.md) → `OpenURLEvent`

## Constructor

```js
new OpenURLEvent(type, init)
```

- `type`: `string`.
- `init`: `{ url?: string, activity: Activity, cancelable?: boolean }`. `activity` is required (throws `TypeError` if omitted or not an [`Activity`](activity.md)); `url` defaults to `''`.

## Instance properties

Also inherits properties from [`Event`](event.md).

| Property | Description |
| --- | --- |
| `url` <small>read-only</small> | The full URL string that opened the app |
| `activity` <small>read-only</small> | The [`Activity`](activity.md) that received the link |

## Events using this class

| Target | Events |
| --- | --- |
| [`Application`](application.md) | `openurl` |

System-dispatched `openurl` events have `cancelable: false` and `target === application`.

## Example

```js
application.addEventListener('openurl', (e) => {
  console.log(e instanceof OpenURLEvent, e.url, application.activities.includes(e.activity));
});
```

## Corresponding Android API

`intent.getDataString()` from `android.content.Intent` and the receiving `Activity`.

## See also

- [`Application`](application.md): `openurl` and `openURL()`
- [Handling links that open the app](../guides/open-links.md)
