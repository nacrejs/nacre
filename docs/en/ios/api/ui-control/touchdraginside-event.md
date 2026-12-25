---
type: reference
native: UIControlEventTouchDragInside
---

# `UIControl`: `touchdraginside` event

The **`touchdraginside`** event fires when a finger held down moves within the control's bounds.

## Syntax

```
addEventListener('touchdraginside', (event) => { })
```

## Event object

[`UIControlTouchEvent`](../ui-control-touch-event.md). Besides `type` and `target`, it carries two read-only fields:

| Field | Type | Meaning |
| --- | --- | --- |
| [`location`](../ui-control-touch-event/location.md) | [`CGPoint`](../structs.md) or `null` | The finger's position, in this control's own coordinate system, in [pt](../units.md). `null` when fired by [`sendActionsForControlEvents()`](sendactionsforcontrolevents.md) |
| [`tapCount`](../ui-control-touch-event/tapcount.md) | number | The number of consecutive taps, counted in taps. 0 when fired by `sendActionsForControlEvents()` |

It cannot be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## When it fires

- Fires once per movement of the finger inside the control, continuously while it moves.
- Fired by all controls.

### Event sequence of a touch

A plain tap (press, no movement, release):

```
touchdown → touchupinside
```

Pressing, sliding out, then releasing:

```
touchdown
→ touchdraginside (fires once per finger movement inside)
→ touchdragexit (once)
→ touchdragoutside (fires once per finger movement outside)
→ touchupoutside
```

Sliding out, sliding back in, then releasing: after `touchdragoutside` come `touchdragenter` and `touchdraginside`, and finally `touchupinside`.

## Examples

```js
const card = new UIControl();
card.addEventListener('touchdraginside', (e) => {
  const { location } = e;
  if (location !== null) {
    console.log(location.x, location.y);
  }
});
```

**Effect**: While a finger held down moves within `card`, the console keeps printing the finger's coordinates.

## Corresponding iOS API

`UIControlEventTouchDragInside`. Natively it is registered with `addTarget:action:forControlEvents:`; here, use [`addEventListener()`](addeventlistener.md).

## See also

- [`touchdragoutside`](touchdragoutside-event.md): moving outside the control
- [Touch location](../ui-control.md#touch-location)
- [When callbacks run](../ui-control.md#when-callbacks-run)
