---
type: reference
native: "UIGestureRecognizerDelegate gestureRecognizerShouldBegin:"
---

# `UIGestureRecognizer`: `beforebegin` event

The **`beforebegin`** event fires when the system asks this recognizer whether it should begin recognizing a gesture. If a listener calls `preventDefault()`, the gesture does not begin this time.

## Syntax

```
addEventListener('beforebegin', (event) => { })
```

## Event object

[`UIGestureRecognizerEvent`](../ui-gesture-recognizer-event.md). Besides `type` and `target` (this recognizer), it carries two read-only fields:

| Field | Type | Meaning |
| --- | --- | --- |
| [`location`](../ui-gesture-recognizer-event/location.md) | [`CGPoint`](../cg-point.md) or `null` | The position of the gesture at this moment, in the coordinate system of the view the recognizer is attached to, in [pt](../units.md). With several fingers, it is their center point |
| [`numberOfTouches`](../ui-gesture-recognizer-event/numberoftouches.md) | Number | The number of fingers taking part in the gesture at this moment |

The `beforebegin` of the pan, pinch, and rotation recognizers is this class too: the gesture hasn't begun, so there is no distance moved, scale, or similar value yet.

Cancelable: `event.cancelable` is `true`. If `preventDefault()` is called, the gesture does not begin this time, and the recognizer fires none of its events such as [`began`](began-event.md) and [`ended`](ended-event.md).

## When it fires

- Fires when the recognizer is about to recognize the gesture, before [`began`](began-event.md) ([`ended`](ended-event.md) for discrete gestures). At most once per gesture (from the iOS definition).
- Fires on the spot. After firing the event, the system waits for all listeners to finish before deciding whether to begin. This differs from the recognizer's other four events: they fire after the fact, once the current JS finishes running.
- When the event has several listeners, the gesture does not begin if any one of them calls `preventDefault()`.
- If a listener throws, the other listeners for the same event still run. The exception fires `error` on [`application`](../application.md#unhandled-exceptions-dont-terminate-the-app). Throwing is not the same as calling `preventDefault()`.
- With no listeners, the system does not ask and the gesture begins as usual. The same holds after the last listener is removed.

> **Note**: The system waits while listeners run. In a listener, only make the decision; do nothing time-consuming.

### Only on recognizers you create or navigation controller recognizers

Recognizers the app creates with `new`, as well as [`UINavigationController`](../ui-navigation-controller.md)'s built-in recognizers ([`interactivePopGestureRecognizer`](../ui-navigation-controller/interactivepopgesturerecognizer.md), [`interactiveContentPopGestureRecognizer`](../ui-navigation-controller/interactivecontentpopgesturerecognizer.md), [`barHideOnSwipeGestureRecognizer`](../ui-navigation-controller/barhideonswipegesturerecognizer.md), and [`barHideOnTapGestureRecognizer`](../ui-navigation-controller/barhideontapgesturerecognizer.md)), can listen for `beforebegin`. Other UIKit-owned recognizers, such as a scroll view's [`panGestureRecognizer`](../ui-scroll-view/pangesturerecognizer.md), are managed by the system, which decides itself whether they begin. Listening on one throws `TypeError`, the listener is not added, and the recognizer's behavior does not change:

```
beforebegin is only available on gesture recognizers you create or navigation controller recognizers: this one belongs to UIKit (for example a scroll view's built-in pan) and its delegate cannot be replaced
```

## Examples

```js
const sheet = new UIView();
const pan = new UIPanGestureRecognizer();
pan.addEventListener('beforebegin', (event) => {
  const { location } = event;
  if (location === null || location.y > 44) event.preventDefault();
});
sheet.addGestureRecognizer(pan);
```

**Effect**: the drag begins only if, when it is about to be recognized, the finger is within the top 44 pt of `sheet`; dragging in the lower part makes `pan` fire no events.

## Corresponding iOS API

`gestureRecognizerShouldBegin:` of `UIGestureRecognizerDelegate` returning `NO` corresponds to calling `event.preventDefault()` here. There is no need to set the recognizer's `delegate`; just listen for this event.

## See also

- [`recognizesSimultaneouslyWith`](recognizessimultaneouslywith.md): the other thing the system asks, whether it can recognize at the same time as other recognizers
- [`began`](began-event.md): fires after the gesture begins
- [`requireGestureRecognizerToFail()`](requiregesturerecognizertofail.md): waits until another recognizer fails before recognizing
