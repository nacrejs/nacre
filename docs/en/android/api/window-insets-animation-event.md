---
type: reference
native: android.view.WindowInsetsAnimation.Callback
status: partial
---

# `WindowInsetsAnimationEvent`

**`WindowInsetsAnimationEvent`** is the event object for [`Activity`](activity.md)'s `windowinsetsanimationprepare`, `windowinsetsanimationstart`, and `windowinsetsanimationend` events, carrying [`animation`](#instance-properties).

**Inheritance**: [`Event`](event.md) → `WindowInsetsAnimationEvent`

## Constructor

```js
new WindowInsetsAnimationEvent(type, init?)
```

- `type`: `string`.
- `init`: optional `{ animation?: WindowInsetsAnimation | null, cancelable?: boolean }`. Defaults `animation` to `null`.

## Instance properties

Also inherits properties from [`Event`](event.md).

| Property | Description |
| --- | --- |
| `animation` <small>read-only</small> | The associated [`WindowInsetsAnimation`](window-insets-animation.md) instance, or `null` |

## Events using this class

| Target | Events |
| --- | --- |
| [`Activity`](activity.md) | `windowinsetsanimationprepare`, `windowinsetsanimationstart`, `windowinsetsanimationend` |

System-dispatched events have `cancelable: false`.

## Example

```js
activity.addEventListener('windowinsetsanimationstart', (ev) => {
  const anim = ev.animation;
  if (!anim) return;
  console.log(anim.typeMask, anim.durationMillis, anim.upperBound?.bottom);
});
```

## Corresponding Android API

`WindowInsetsAnimation.Callback`: `onPrepare(animation)`, `onStart(animation, bounds)`, and `onEnd(animation)`.

## See also

- [`WindowInsetsAnimation`](window-insets-animation.md)
- [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md)
- [Moving UI with the keyboard](../guides/keyboard.md)
