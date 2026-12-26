---
type: reference
native: android.view.GestureDetector
status: partial
---

# `GestureDetector`

A **`GestureDetector`** represents a gesture detector: it watches the touches on a view, recognizes a tap, a double tap, a long press, a pan and a fling, and dispatches the corresponding event when it recognizes one.

The app doesn't feed touch events to a detector. Write a view into its [`view`](gesture-detector/view.md), and once the view is put in an activity, the runtime hands the touches on that view to it. The thresholds it uses to judge (how far counts as a pan, how long counts as a long press, how far apart two taps can be to count as a double tap) are the system's, the same as the [`ViewConfiguration`](view-configuration.md) of that activity.

**Inheritance**: [`EventTarget`](event-target.md) → `GestureDetector`

For how to tell a single tap from a double tap and how to drag a view, see the guide [Responding to touch and gestures](../guides/touch.md).

## Constructor

[`GestureDetector()`](gesture-detector/constructor.md)

Creates a detector that isn't attached to any view yet.

## Instance properties

| Property | Description |
| --- | --- |
| [`view`](gesture-detector/view.md) | Which view's touches to recognize |
| [`isLongpressEnabled`](gesture-detector/islongpressenabled.md) | Whether holding still counts as a long press |

## Events

All are dispatched synchronously and are cancelable: calling `e.preventDefault()` cancels the host view's default pressed state and `click` for the ongoing gesture.

| Event | Event object | When it is dispatched |
| --- | --- | --- |
| [`down`](gesture-detector/down-event.md) | [`GestureDetectorEvent`](gesture-detector-event.md) | A finger is pressed down |
| [`showpress`](gesture-detector/showpress-event.md) | `GestureDetectorEvent` | After the press, the finger hasn't moved or lifted, and `ViewConfiguration.tapTimeout` has passed |
| [`singletapup`](gesture-detector/singletapup-event.md) | `GestureDetectorEvent` | The finger lifts after a tap |
| [`pan`](gesture-detector/pan-event.md) | [`GestureDetectorPanEvent`](gesture-detector-pan-event.md) | A finger is panning |
| [`fling`](gesture-detector/fling-event.md) | [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md) | The finger lifts while moving fast |
| [`longpress`](gesture-detector/longpress-event.md) | `GestureDetectorEvent` | A finger has held still long enough |
| [`singletapconfirmed`](gesture-detector/singletapconfirmed-event.md) | `GestureDetectorEvent` | There was a tap and no second tap followed |
| [`doubletap`](gesture-detector/doubletap-event.md) | `GestureDetectorEvent` | The second tap of a double tap is pressed down |
| [`doubletapevent`](gesture-detector/doubletapevent-event.md) | `GestureDetectorEvent` | Every touch event within the second tap of a double tap |

## A detector is attached to a view

- **A detector watches one view, and a view can have several detectors.** Writing the detector's `view` to another view moves it there; writing `null` takes it off.
- **A detector only starts working after the view is put in an activity.** When the view is taken out, the detector stops; when it is put back, it continues. While the view is free you can already write `view` and add listeners.
- **The view holds its detectors.** Once a detector is attached you don't need to keep a reference to it separately, and the listeners stay valid.
- **When a detector has listeners, the view takes the whole gesture.** After a finger is pressed on this view, the moves and the lift all go to it and the parent views don't receive them, the same as when the view listens to touch events itself. A scrollable parent can still take the gesture away midway; see [`disallowsParentIntercept`](view/disallowsparentintercept.md).
- The view's [`click`](view/click-event.md) and [`longclick`](view/longclick-event.md) are dispatched as usual.

## The order of events

Measured on a Pixel 6 (Android 17):

| Gesture | Events dispatched, in order |
| --- | --- |
| A tap | `down`, `singletapup`, and 300 milliseconds later `singletapconfirmed` |
| A double tap | `down`, `singletapup`, `doubletap`, `doubletapevent`, `down`, `doubletapevent` |
| Holding still | `down`, `showpress`, `longpress` |
| Holding still, with `isLongpressEnabled` `false` | `down`, `showpress` |
| A swipe | `down`, several `pan`, `fling` |

300 milliseconds is the [`ViewConfiguration.doubleTapTimeout`](view-configuration/doubletaptimeout.md) on this phone.

## Examples

### Telling a tap from a double tap

Start from a blank app.

```js
application.addEventListener('activitycreate', (e) => {
  const photo = new TextView();
  photo.text = 'Tap once or twice';
  photo.textSize = 24;

  const detector = new GestureDetector();
  detector.addEventListener('singletapconfirmed', () => {
    console.log('Tapped once');
  });
  detector.addEventListener('doubletap', () => {
    console.log('Tapped twice');
  });
  detector.view = photo;

  e.activity.contentView = photo;
});
```

**Effect**

- Tapping once prints `Tapped once` in the console after about 300 milliseconds.
- Tapping twice quickly prints only `Tapped twice`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new GestureDetector(context, listener)` | `new GestureDetector()`, then `addEventListener()` |
| Calling `detector.onTouchEvent(event)` in `onTouchEvent` or an `OnTouchListener` | `detector.view = view` |
| `detector.setIsLongpressEnabled(false)` | `detector.isLongpressEnabled = false` |
| `OnGestureListener.onDown` / `onShowPress` / `onSingleTapUp` / `onScroll` / `onFling` / `onLongPress` | `down` / `showpress` / `singletapup` / `pan` / `fling` / `longpress` events |
| `OnDoubleTapListener.onSingleTapConfirmed` / `onDoubleTap` / `onDoubleTapEvent` | `singletapconfirmed` / `doubletap` / `doubletapevent` events |

Java's callbacks must return whether they handled the event; here the events are dispatched synchronously, and calling `preventDefault()` cancels the host view's default press and click.

## See also

- [Responding to touch and gestures](../guides/touch.md)
- [`ScaleGestureDetector`](scale-gesture-detector.md): recognizes pinch to zoom
- [`ViewConfiguration`](view-configuration.md): the thresholds the detector uses
- [`MotionEvent`](motion-event.md): the touch event carried on the events
