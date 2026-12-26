# Responding to touch and gestures

This guide covers how to make a view respond to the user's fingers: taps and long presses, reading the position of a finger, following a finger as it pans, recognizing gestures such as a double tap, a fling and pinch to zoom, computing the velocity at release, panning inside a scrollable container, and judging gestures by the system's thresholds.

## Recommended approach

- **If you only need to know "it was tapped" or "it was long-pressed", listen to `click` and `longclick`.** Any view can listen to them; it doesn't have to be a button, and you don't need to write `isClickable`. Don't work out taps from touch events yourself.
- **Use detectors to recognize gestures.** Use a [`GestureDetector`](../api/gesture-detector.md) for a tap, a double tap, a pan and a fling, and a [`ScaleGestureDetector`](../api/scale-gesture-detector.md) for pinch to zoom. They judge by the system's thresholds.
- **When you handle touch events yourself, read the thresholds from `activity.viewConfiguration`.** Don't hard-code numbers for how far a finger has to move to count as a pan or how fast it has to be moving at release to count as a fling.
- **Put detectors on a view that doesn't move.** When panning a view, put the detector on its parent view, so what is measured is the distance the finger travels on the screen.
- **When panning inside a scrollable container, write `disallowsParentIntercept = true`.** Otherwise the container takes the gesture away midway and scrolls itself.

## First example

Starting from a blank app, put a card at the top of the activity: tapping it counts the taps, and holding it shows "Long-pressed".

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.paddingStart = 24;
  page.paddingEnd = 24;

  const card = new TextView();
  card.text = 'Tap me, or hold me';
  card.textSize = 18;
  card.paddingTop = 24;
  card.paddingBottom = 24;
  card.paddingStart = 16;
  const background = new GradientDrawable();
  background.color = '#e8eefc';
  background.cornerRadius = 12;
  card.background = background;

  let taps = 0;
  card.addEventListener('click', () => {
    taps++;
    card.text = 'Tapped ' + taps + ' times';
  });
  card.addEventListener('longclick', () => {
    card.text = 'Long-pressed';
  });

  page.addView(card);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top + 16;
  });
});
```

**Effect**

- Below the status bar is a light blue card with rounded corners.
- Tapping once changes the text to "Tapped 1 times", and tapping again changes it to "Tapped 2 times".
- Holding without releasing changes the text to "Long-pressed" after a while. Releasing afterward doesn't count as a tap, and the count doesn't change. On a Pixel 6 (Android 17), holding for 400 milliseconds counts as a long press.

To try one of the sections below on its own, write these lines first and then put that section's code after them:

```js
const page = new LinearLayout();
const card = new TextView();
page.addView(card);
```

The effects described in the sections below are all for after `page` is put in an activity.

## Taps and long presses

```js
card.addEventListener('click', () => console.log('Tapped'));
card.addEventListener('longclick', () => console.log('Long-pressed'));
```

**Effect**: Tapping `card` once prints `Tapped`. Holding without releasing prints `Long-pressed` while the finger is still down; releasing afterward doesn't print `Tapped`.

- A view with a `click` listener can be tapped, and a view with a `longclick` listener can be long-pressed. You don't need to write [`isClickable`](../api/view/isclickable.md) or [`isLongClickable`](../api/view/islongclickable.md); even if you write `false`, they can still be tapped.
- Both events are dispatched on the turn after the system recognizes the tap or long press, can't be canceled, and carry no finger position. When you need the position, listen to touch events, see [Reading the finger's position](#reading-the-fingers-position).
- The long press time limit is [`ViewConfiguration.longPressTimeout`](../api/view-configuration/longpresstimeout.md). The user can change it in the system's accessibility settings.

## Not responding to taps for a while

```js
card.addEventListener('click', () => console.log('Submit'));
card.isEnabled = false;
card.alpha = 0.4;
```

**Effect**: `card` is semi-transparent, and tapping it doesn't print `Submit`. After writing `card.isEnabled = true` it can be tapped again.

A view whose [`isEnabled`](../api/view/isenabled.md) is `false` doesn't receive any touch events and doesn't dispatch `click`. To let the user see that it isn't usable, change its look at the same time, for example lower its [`alpha`](../api/view/alpha.md).

## Changing the look while pressed

While a finger is down, make the view change color to tell the user "it was pressed":

```js
const background = new GradientDrawable();
background.color = '#ffffff';
card.background = background;
card.addEventListener('touchstart', () => { background.color = '#e0e0e0'; });
card.addEventListener('touchend', () => { background.color = '#ffffff'; });
card.addEventListener('touchcancel', () => { background.color = '#ffffff'; });
card.addEventListener('click', () => console.log('Tapped'));
```

**Effect**: When a finger is pressed down, `card` turns light gray, and when it lifts it turns white again; tapping once prints `Tapped` as usual.

- Listen to all three touch events: when the gesture is taken away by a scrollable parent view, the view receives `touchcancel` and no `touchend`.
- Listening to touch events doesn't affect `click` or `longclick`.
- When a finger is held on a tappable view, the system also sets [`isPressed`](../api/view/ispressed.md) to `true`. There is no event when it changes, so to change the look as the press happens, listen to touch events.

## Reading the finger's position

```js
card.addEventListener('touchstart', (e) => {
  const p = e.pointers[0];
  console.log(p.x.toFixed(1), p.y.toFixed(1), p.screenX.toFixed(1), p.screenY.toFixed(1));
});
```

**Effect**: Pressing `card` once prints the position of the finger relative to `card`, then its position relative to the screen, in [dp](../api/units.md). On a Pixel 6 (Android 17), pressing at the exact center of a 411.4 × 44.6 dp view read an `x` and `y` of 205.7 and 22.1.

There are four touch events, and the event object of each is a [`MotionEvent`](../api/motion-event.md):

| Event | When |
| --- | --- |
| [`touchstart`](../api/view/touchstart-event.md) | A finger is pressed down |
| [`touchmove`](../api/view/touchmove-event.md) | A finger that is down moves |
| [`touchend`](../api/view/touchend-event.md) | A finger lifts |
| [`touchcancel`](../api/view/touchcancel-event.md) | The gesture is taken away midway by another view |

- [`pointers`](../api/motion-event/pointers.md) holds every finger on the screen: `x` and `y` are relative to this view, `screenX` and `screenY` are relative to the screen, and there are also pressure, contact area and so on.
- [`downTime`](../api/motion-event/downtime.md) and [`eventTime`](../api/motion-event/eventtime.md) are the time of the press and the time of this event, in milliseconds, on the same clock as `performance.now()`, so they can be subtracted directly.
- Touch events are dispatched synchronously and can be canceled: calling `e.preventDefault()` cancels the host view's default pressed state, `click`, and `longclick` for this gesture.

### Which view the touch goes to

When a view has a listener for any touch event, it takes this gesture when a finger is pressed down: the later `touchmove` and `touchend` events all go to it, and its parent views don't receive them. Touch events don't propagate upward.

```js
page.addEventListener('touchstart', () => console.log('Outer'));
const onInner = () => console.log('Inner');
card.addEventListener('touchstart', onInner);
```

**Effect**: Tapping `card` prints only `Inner`. After running `card.removeEventListener('touchstart', onInner)`, tapping `card` again prints `Outer`: `card` no longer listens, so the gesture goes to the parent view.

- The view doesn't have to be tappable: a view that only listens to touch events also takes the whole gesture.
- A detector attached to the view that has listeners (the next few sections) also takes the whole gesture in the same way.
- A scrollable parent view can take the gesture away midway, see [Dragging inside a scrollable container](#dragging-inside-a-scrollable-container).

## Moving a view with the finger

```js
let lastX = 0;
let lastY = 0;
card.addEventListener('touchstart', (e) => {
  lastX = e.pointers[0].screenX;
  lastY = e.pointers[0].screenY;
});
card.addEventListener('touchmove', (e) => {
  const p = e.pointers[0];
  card.translationX += p.screenX - lastX;
  card.translationY += p.screenY - lastY;
  lastX = p.screenX;
  lastY = p.screenY;
});
card.addEventListener('touchend', () => {
  card.animate({ translationX: 0, translationY: 0 }, { duration: 200 });
});
```

**Effect**: Holding `card` and dragging moves it with the finger; after release it returns to its original position in 200 milliseconds.

- Use `screenX` and `screenY` to work out how far the finger has moved. `x` and `y` are relative to the view itself, and once the view moves with the finger, the finger's position relative to it barely changes.
- [`translationX`](../api/view/translationx.md) and [`translationY`](../api/view/translationy.md) shift the view away from where the layout put it, in dp, without affecting the positions of other views.
- When a finger moves, the system accumulates several samples into one `touchmove`, and the earlier samples are in [`history`](../api/motion-event/history.md). To move a view with the finger you only need the latest position; when drawing a handwriting trail, use `history` too, so the line is smooth.

## Velocity at release

Use a [`VelocityTracker`](../api/velocity-tracker.md) to compute how fast the finger is moving at the moment it lifts:

```js
const tracker = new VelocityTracker();
card.addEventListener('touchstart', (e) => tracker.addMovement(e));
card.addEventListener('touchmove', (e) => tracker.addMovement(e));
card.addEventListener('touchend', (e) => {
  tracker.addMovement(e);
  const v = tracker.getVelocity();
  if (v === null) return;
  console.log(v.x.toFixed(0), v.y.toFixed(0));
});
```

**Effect**: Swiping to the right on `card` and releasing prints the velocity at release, in dp/s, positive to the right and downward. On a Pixel 6 (Android 17), swiping across 300 pixels in 305 milliseconds read about 381 dp/s.

- Hand all three events to it: `touchstart` makes it forget the previous gesture, and `touchend` makes it include the moment of release. It uses the samples in the `history` of `touchmove` by itself.
- Velocity is in dp/s, see [Units](../api/units.md#speed-dp-per-second).
- When you don't want too large a velocity, give [`getVelocity()`](../api/velocity-tracker/getvelocity.md) an upper limit: `tracker.getVelocity({ maxVelocity: 4000 })`.

## Telling a single tap from a double tap

```js
const detector = new GestureDetector();
detector.addEventListener('singletapconfirmed', () => console.log('Tapped once'));
detector.addEventListener('doubletap', () => console.log('Tapped twice'));
detector.view = card;
```

**Effect**: Tapping `card` once prints `Tapped once` after about 300 milliseconds. Tapping twice quickly prints only `Tapped twice`.

- Write [`view`](../api/gesture-detector/view.md) to attach the detector to a view. While the view is on an activity, the runtime hands its touches to the detector; you don't feed it events yourself.
- `singletapconfirmed` has to wait for [`ViewConfiguration.doubleTapTimeout`](../api/view-configuration/doubletaptimeout.md) (300 milliseconds on a Pixel 6) to be sure there is no second tap, so it comes later. When you don't need to tell a double tap apart, use `click`, which arrives as soon as the finger lifts.
- For a tap, the detector dispatches `down` and `singletapup` in that order, and 300 milliseconds later `singletapconfirmed`. For a double tap the order is `down`, `singletapup`, `doubletap`, `doubletapevent`, `down`, `doubletapevent`.
- For holding without releasing the order is `down`, `showpress`, `longpress`. When you don't want a long press, write [`isLongpressEnabled`](../api/gesture-detector/islongpressenabled.md) as `false`, and there is only `showpress`.

## Panning and flinging

Use the detector's [`pan`](../api/gesture-detector/pan-event.md) for panning, and [`fling`](../api/gesture-detector/fling-event.md) for a fast fling at release. Put the detector on `page`, which doesn't move:

```js
const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  card.translationX += e.deltaX;
  card.translationY += e.deltaY;
});
detector.addEventListener('fling', (e) => {
  card.animate({
    translationX: card.translationX + e.velocityX * 0.2,
    translationY: card.translationY + e.velocityY * 0.2,
  }, { duration: 300 });
});
detector.view = page;
```

**Effect**: Dragging on `page` moves `card` with the finger; swiping quickly and releasing makes `card` slide a bit further in the direction of the swipe.

- The [`deltaX`](../api/gesture-detector-pan-event/deltax.md) and [`deltaY`](../api/gesture-detector-pan-event/deltay.md) of `pan` are how many more dp the finger has moved since the previous one, positive to the right and downward.
- The [`velocityX`](../api/gesture-detector-fling-event/velocityx.md) and [`velocityY`](../api/gesture-detector-fling-event/velocityy.md) of `fling` are the velocity at release, in dp/s. On a Pixel 6 (Android 17), swiping to the right across 300 pixels in 305 milliseconds received `down`, 26 `pan` events and one `fling`, with a `velocityX` of about 380.9.
- If the release isn't fast enough there is no `fling`. How fast counts as fast is [`minimumFlingVelocity`](../api/view-configuration/minimumflingvelocity.md).
- If the detector is on `card` itself, then once `card` moves, the distance measured isn't the distance the finger travels on the screen.
- When a finger is pressed on a child view that is listening to touch events, the child view takes the gesture, and the detector on `page` doesn't receive it.

## Pinch to zoom

```js
const zoom = new ScaleGestureDetector();
zoom.addEventListener('scale', (e) => {
  const scale = Math.max(0.5, Math.min(3, card.scaleX * e.scaleFactor));
  card.scaleX = scale;
  card.scaleY = scale;
});
zoom.view = page;
```

**Effect**: Spreading two fingers on `page` enlarges `card`; pinching reduces it, limited to between 0.5 and 3 times.

- [`scaleFactor`](../api/scale-gesture-event/scalefactor.md) is the scale ratio of this step compared with the previous one, so multiply it into the current ratio.
- [`focusX`](../api/scale-gesture-event/focusx.md) and [`focusY`](../api/scale-gesture-event/focusy.md) are the midpoint of the two fingers, relative to the view the detector is on, in dp. Use them to scale around the middle of the fingers.
- One finger can scale too: tap once, then hold the second tap and drag up and down. On a Pixel 6 (Android 17), dragging the second tap down 300 pixels received `scalebegin`, 33 `scale` events and `scaleend`. When you don't want this kind of scaling, write [`isQuickScaleEnabled`](../api/scale-gesture-detector/isquickscaleenabled.md) as `false`.
- The two fingers have to be at least [`minimumScalingSpan`](../api/view-configuration/minimumscalingspan.md) apart before scaling starts.

## Dragging inside a scrollable container

When a view inside a [`ScrollView`](../api/scroll-view.md) listens to touch events and a finger moves some distance in the scroll direction, the `ScrollView` takes the gesture away and scrolls itself: the view receives `touchcancel` and afterward doesn't receive `touchend`. To let the drag belong to this view, write [`disallowsParentIntercept`](../api/view/disallowsparentintercept.md):

```js
const scroller = new ScrollView();
scroller.contentView = page;
card.disallowsParentIntercept = true;
card.addEventListener('touchmove', (e) => console.log(e.pointers[0].y.toFixed(1)));
card.addEventListener('touchend', () => console.log('Released'));
```

**Effect**: After `scroller` is put in an activity, pressing on `card` and dragging up keeps printing the finger's position, prints `Released` on release, and `scroller` doesn't scroll. On a Pixel 6 (Android 17), swiping up 400 pixels: without `disallowsParentIntercept` the `ScrollView` scrolled 521 pixels and `card` received `touchcancel`; with it, it didn't scroll and `card` received `touchend`.

It takes effect at the moment a finger is pressed down, and changing it during a gesture takes effect from the next press. To decide dynamically during an ongoing gesture (for example, releasing the gesture back to an outer container when reaching an edge), call [`requestDisallowInterceptTouchEvent()`](../api/view/requestdisallowintercepttouchevent.md) inside `touchstart` or `touchmove`. Write it only on views that really want to handle the drag themselves; otherwise the user can't scroll the list when pressing on this view.

## Multiple fingers

[`pointers`](../api/motion-event/pointers.md) holds every finger on the screen. The `id` of the same finger doesn't change from press to lift; recognize a finger by its `id`, not by its position in the array.

```js
card.addEventListener('touchstart', (e) => {
  const index = e.actionIndex ?? 0;
  console.log('Finger number ' + e.pointers.length + ' was pressed down, its id is ' + e.pointers[index].id);
});
```

**Effect**: Pressing one finger down prints `Finger number 1 was pressed down, its id is 0`.

- When another finger is pressed down or one lifts, `touchstart` and `touchend` are dispatched once each, and [`actionIndex`](../api/motion-event/actionindex.md) points to the finger that was pressed down or lifted.
- To read the velocity of a particular finger with a `VelocityTracker`: `tracker.getVelocity({ pointerId: 1 })`.

## Using the system's thresholds

When you judge gestures from touch events yourself, read the thresholds from the activity:

```js
card.addEventListener('touchstart', () => {
  const activity = card.activity;
  if (activity === null) return;
  const config = activity.viewConfiguration;
  console.log(config.touchSlop, config.minimumFlingVelocity.toFixed(1), ViewConfiguration.longPressTimeout);
});
```

**Effect**: Pressing `card` once prints `8 49.9 400` on a Pixel 6 (Android 17): a finger that moves more than 8 dp counts as a pan, a release faster than about 50 dp/s counts as a fling, and holding for 400 milliseconds counts as a long press.

| What to judge | What to use |
| --- | --- |
| How far to move to count as a pan | [`touchSlop`](../api/view-configuration/touchslop.md), dp |
| Whether two taps count as a double tap | [`doubleTapSlop`](../api/view-configuration/doubletapslop.md) (dp) and [`ViewConfiguration.doubleTapTimeout`](../api/view-configuration/doubletaptimeout.md) (milliseconds) |
| How long to hold to count as a long press | [`ViewConfiguration.longPressTimeout`](../api/view-configuration/longpresstimeout.md), milliseconds |
| How fast a release has to be to count as a fling | [`minimumFlingVelocity`](../api/view-configuration/minimumflingvelocity.md), dp/s; at most [`maximumFlingVelocity`](../api/view-configuration/maximumflingvelocity.md) |
| How far apart two fingers have to be to start scaling | [`minimumScalingSpan`](../api/view-configuration/minimumscalingspan.md), dp |

- Distances and velocities are on [`activity.viewConfiguration`](../api/activity/viewconfiguration.md), and each read is a new snapshot; time limits are static properties on the [`ViewConfiguration`](../api/view-configuration.md) class, and each read asks the system.
- There is no event when these values change. Read them when you use them; don't read them once at startup and keep them.

## Vibrating once

```js
card.addEventListener('click', () => {
  const vibrated = card.performHapticFeedback('confirm');
  console.log(vibrated);
});
```

**Effect**: Tapping `card` makes the phone vibrate once in the "confirm" pattern and prints `true` or `false`.

- The argument is the vibration pattern, such as `'confirm'`, `'reject'` or `'longPress'`; for all the values see [`performHapticFeedback()`](../api/view/performhapticfeedback.md).
- When the view's [`isHapticFeedbackEnabled`](../api/view/ishapticfeedbackenabled.md) is `false`, it doesn't vibrate and returns `false`.
- The view has to be on an activity; when it isn't, `InvalidStateError` is thrown.

## Triggering a tap from code

```js
card.addEventListener('click', () => console.log('Tapped'));
const refresh = () => {
  if (card.activity === null) return;
  console.log(card.performClick());
};
```

**Effect**: Calling `refresh()` while `card` is on an activity prints `true` first and then `Tapped`: `click` is dispatched just as when the user taps, on the next turn.

- [`performClick()`](../api/view/performclick.md) returns `true` when the view has a `click` listener. [`performLongClick()`](../api/view/performlongclick.md) is the same, and dispatches `longclick`.
- When the view isn't on an activity, both throw `InvalidStateError`.

## See also

- [`MotionEvent`](../api/motion-event.md): the event object of touch events
- [`GestureDetector`](../api/gesture-detector.md), [`ScaleGestureDetector`](../api/scale-gesture-detector.md): gesture detectors
- [`VelocityTracker`](../api/velocity-tracker.md): compute velocity
- [`ViewConfiguration`](../api/view-configuration.md): the system's thresholds
- [`View`](../api/view.md): touch-related properties and events
- [Units](../api/units.md): dp and dp/s
- [Making views move](animation.md): `animate()`
- [Making a scrollable activity](scrolling.md)
