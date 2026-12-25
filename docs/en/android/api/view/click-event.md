---
type: reference
native: "android.view.View#setOnClickListener"
---

# `View`: `click` event

The **`click`** event is dispatched when the user taps the view: a finger goes down on the view and then lifts on the view. Any view can receive it; it doesn't have to be a button.

## Syntax

```
view.addEventListener('click', (event) => { })
```

## Event object

A plain `Event`, with no fields besides `type` and `target`, and no tap position. `target` is the view that was tapped, which is the same JS object you added the listener to.

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

To know the finger's position, listen for [`touchstart`](touchstart-event.md) and [`touchend`](touchend-event.md).

## When it is dispatched

- The user tapped the view. After the system recognizes it as a tap, the runtime dispatches on the next turn, not at the moment the system handles the touch.
- A view with a `click` listener can be tapped, even if [`isClickable`](isclickable.md) was written as `false`.
- A view whose [`isEnabled`](isenabled.md) is `false` doesn't dispatch.
- When the view also has a [`longclick`](longclick-event.md) listener, if you let go after a long press has dispatched `longclick`, `click` isn't dispatched.
- When code calls [`performClick()`](performclick.md), it is dispatched once, also on the next turn.
- It is also dispatched when the view is activated with a keyboard or a screen reader.
- The view has to be in an activity to receive it. You can add the listener while the view is free, and it starts receiving once the view is put into an activity; if it is taken off and put back, the listener is still there.
- The event is only dispatched to the view that was tapped, and isn't passed to the parent. When the tap lands on a child view that is listening for `click`, the parent doesn't receive that tap.

## Examples

```js
const counter = new TextView();
let taps = 0;
counter.text = 'Tap me';
counter.addEventListener('click', (e) => {
  taps++;
  counter.text = 'Tapped ' + taps + ' times';
  console.log(e.target === counter, e.cancelable);
});
```

**Effect**: After `counter` is put into an activity, each tap changes the text to "Tapped 1 times", "Tapped 2 times", and so on, and the console prints `true false`.

```js
application.addEventListener('activitycreate', (e) => {
  const box = new View();
  box.layout = { width: 120, height: 120 };
  box.background = new ColorDrawable('#3366cc');
  box.addEventListener('click', () => {
    box.alpha = box.alpha === 1 ? 0.5 : 1;
  });
  const root = new FrameLayout();
  root.addView(box);
  e.activity.contentView = root;
});
```

**Effect**: At the top-left of the activity is a blue square of 120 × 120 dp, with its upper part under the status bar. Each tap switches the square between translucent and opaque.

## Corresponding Android API

`View.setOnClickListener(View.OnClickListener)`. Here you use `addEventListener('click', …)`, and the same view can have several listeners. In Java, setting a listener also makes the view clickable as a side effect; here reading `isClickable` still gives the value you wrote, and after the last listener is removed, whether it can be tapped is decided by `isClickable`.

## See also

- [`longclick`](longclick-event.md): long press
- [`performClick()`](performclick.md): tap from code
- [Responding to touches and gestures](../../guides/touch.md)
- [How the runtime works](../how-it-works.md#events): the rules events share
