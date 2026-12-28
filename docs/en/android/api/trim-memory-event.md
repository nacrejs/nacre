---
type: reference
native: android.content.ComponentCallbacks2
status: partial
---

# `TrimMemoryEvent`

**`TrimMemoryEvent`** is the event object for [`application`](application.md)'s `trimmemory` event, dispatched when the system requests the app to trim memory and carrying [`level`](#instance-properties).

**Inheritance**: [`Event`](event.md) → `TrimMemoryEvent`

## Constructor

```js
new TrimMemoryEvent(type, init)
```

- `type`: `string`.
- `init`: `{ level: TrimMemoryLevel, cancelable?: boolean }`. `level` must be a valid trim memory level; empty or unknown values throw `TypeError`.

## Instance properties

Also inherits properties from [`Event`](event.md).

| Property | Description |
| --- | --- |
| `level` <small>read-only</small> | Memory pressure level: `'runningModerate'`, `'runningLow'`, `'runningCritical'`, `'uiHidden'`, `'background'`, `'moderate'`, or `'complete'` |

## Events using this class

| Target | Events |
| --- | --- |
| [`Application`](application.md) | `trimmemory` |

## Example

```js
application.addEventListener('trimmemory', (e) => {
  console.log(e instanceof TrimMemoryEvent, e.level);
});
```

## Corresponding Android API

`ComponentCallbacks2.onTrimMemory(int level)`, mapping integer constants to camelCase strings (for example, `TRIM_MEMORY_RUNNING_LOW` → `'runningLow'`).

## See also

- [`Application`](application.md)
- [Handling activities and their lifecycle](../guides/activities.md)
