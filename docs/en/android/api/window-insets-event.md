---
type: reference
native: android.view.View.OnApplyWindowInsetsListener
---

# `WindowInsetsEvent`

**`WindowInsetsEvent`** is the event object for [`View`](view.md)'s `insetschange` event, carrying the updated [`WindowInsets`](window-insets.md) instance.

**Inheritance**: [`Event`](event.md) → `WindowInsetsEvent`

## Constructor

```js
new WindowInsetsEvent(type, init?)
```

- `type`: `string`.
- `init`: optional `{ insets?: WindowInsets, cancelable?: boolean }`.

## Instance properties

Also inherits properties from [`Event`](event.md).

| Property | Description |
| --- | --- |
| `insets` <small>read-only</small> | The updated [`WindowInsets`](window-insets.md) instance |

## Events using this class

| Target | Events |
| --- | --- |
| [`View`](view.md) | `insetschange` |

## Example

```js
root.addEventListener('insetschange', (e) => {
  console.log(e instanceof WindowInsetsEvent, e.insets instanceof WindowInsets);
  const bars = e.insets.getInsets(WindowInsetsType.systemBars());
  root.setPadding(bars.left, bars.top, bars.right, bars.bottom);
});
```

## Corresponding Android API

`View.OnApplyWindowInsetsListener.onApplyWindowInsets(View, WindowInsets)`.

## See also

- [`WindowInsets`](window-insets.md)
- [`WindowInsetsType`](window-insets-type.md)
- [`View`](view.md): `rootWindowInsets` and `requestApplyInsets()`
- [Avoiding system bars and cutouts](../guides/window-insets.md)
