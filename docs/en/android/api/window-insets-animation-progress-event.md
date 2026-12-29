---
type: reference
native: android.view.WindowInsetsAnimation.Callback
status: partial
---

# `WindowInsetsAnimationProgressEvent`

**`WindowInsetsAnimationProgressEvent`** is the event object for [`Activity`](activity.md)'s `windowinsetsanimationprogress` event, carrying the current frame's [`windowInsets`](#instance-properties) snapshot and active [`animations`](#instance-properties).

**Inheritance**: [`Event`](event.md) → `WindowInsetsAnimationProgressEvent`

## Constructor

```js
new WindowInsetsAnimationProgressEvent(type, init?)
```

- `type`: `string`.
- `init`: optional `{ windowInsets?: WindowInsets | null, animations?: readonly WindowInsetsAnimation[], cancelable?: boolean }`. Defaults `windowInsets` to `null` and `animations` to a frozen empty array `[]`.

## Instance properties

Also inherits properties from [`Event`](event.md).

| Property | Description |
| --- | --- |
| `windowInsets` <small>read-only</small> | Frame snapshot of [`WindowInsets`](window-insets.md) in native `px`, or `null` |
| `animations` <small>read-only</small> | Read-only array of active [`WindowInsetsAnimation`](window-insets-animation.md) instances |

## Events using this class

| Target | Events |
| --- | --- |
| [`Activity`](activity.md) | `windowinsetsanimationprogress` |

System-dispatched events have `cancelable: false`.

## Example

```js
activity.addEventListener('windowinsetsanimationprogress', (ev) => {
  if (!ev.windowInsets) return;
  const imeBottom = ev.windowInsets.getInsets(WindowInsetsType.ime()).bottom;
  console.log('ime bottom px:', imeBottom, 'active animations:', ev.animations.length);
});
```

## Corresponding Android API

`WindowInsetsAnimation.Callback.onProgress(insets, runningAnimations)`.

## See also

- [`WindowInsetsAnimation`](window-insets-animation.md)
- [`WindowInsetsAnimationEvent`](window-insets-animation-event.md)
- [`WindowInsets`](window-insets.md)
- [Moving UI with the keyboard](../guides/keyboard.md)
