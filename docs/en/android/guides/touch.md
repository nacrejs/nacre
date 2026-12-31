# Responding to touch and gestures

This guide covers how to make a view respond to the user's fingers: taps and long presses, canceling default touch handling with `preventDefault()`, reading the position of a finger, following a finger as it moves, handling multiple fingers, intercepting touches in a parent container, triggering haptic feedback, and triggering clicks from code.

## Recommended approach

- **If you only need to know "it was tapped" or "it was long-pressed", listen to `click` and `longclick`.** Any view can listen to them; it doesn't have to be a button. Don't work out taps from touch events yourself.
- **To suppress default tap handling, call `preventDefault()` in a synchronous touch listener.** Calling `e.preventDefault()` on `touchstart` suppresses the host view's default pressed state, `click`, and `longclick`.
- **When dragging inside a scrollable container, call `requestDisallowInterceptTouchEvent(true)` in a touch listener.** Otherwise the container takes the gesture away midway and scrolls itself.
- **When a parent container needs to intercept gestures, use `touchIntercept` or the `touchintercept` event.** Use the declarative `touchIntercept` property for common directional interception, and listen to `touchintercept` when you need to inspect pointer coordinates.

## First example

Starting from a blank app, put a card at the top of the activity: tapping it counts the taps, and holding it shows "Long-pressed".

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.setPadding(48, 32, 48, 32);

  const card = new TextView(activity);
  card.text = 'Tap me, or hold me';
  card.setTextSize(0, 48);
  card.setPadding(32, 48, 32, 48);
  const background = new GradientDrawable();
  background.setColor(0xffe8eefc | 0);
  background.setCornerRadius(24);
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
  activity.setContentView(page);

  page.addEventListener('insetschange', (ev) => {
    const top = ev.insets.getInsets(WindowInsetsType.systemBars()).top;
    page.setPadding(48, top + 32, 48, 32);
  });
});
```

**Effect**

- Below the status bar is a light blue card with rounded corners.
- Tapping once changes the text to "Tapped 1 times", and tapping again changes it to "Tapped 2 times".
- Holding without releasing changes the text to "Long-pressed" after a while. Releasing afterward doesn't count as a tap, and the count doesn't change.

To try one of the sections below on its own, create the activity page and card inside `activitycreate` first, then put that section's code after them:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  const card = new TextView(activity);
  card.text = 'Card';
  page.addView(card);
  activity.setContentView(page);
  // Put the section's code here
});
```

The effects described in the sections below are all for after `page` is put in an activity.

## Taps and long presses

```js
card.isClickable = true;
card.isLongClickable = true;
card.addEventListener('click', () => console.log('Tapped'));
card.addEventListener('longclick', (e) => {
  console.log('Long-pressed');
  e.preventDefault();
});
```

**Effect**: Tapping `card` once prints `Tapped`. Holding without releasing prints `Long-pressed` while the finger is still down; releasing afterward doesn't print `Tapped`.

- Adding a `click` listener makes [`hasOnClickListeners()`](../api/view.md#instance-methods) return `true`; adding a `longclick` listener makes [`hasOnLongClickListeners()`](../api/view.md#instance-methods) return `true`.
- `longclick` is synchronously cancelable: calling `e.preventDefault()` marks it handled (so calling `performLongClick()` returns `true`). `click` is dispatched after the tap is recognized and carries no finger position. When you need the position, listen to touch events, see [Reading the finger's position](#reading-the-fingers-position).

## Not responding to taps for a while

```js
card.addEventListener('click', () => console.log('Submit'));
card.isEnabled = false;
card.alpha = 0.4;
```

**Effect**: `card` is semi-transparent, and tapping it doesn't print `Submit`. After writing `card.isEnabled = true` it can be tapped again.

A view whose [`isEnabled`](../api/view.md#instance-properties) is `false` doesn't receive any touch events and doesn't dispatch `click`. To let the user see that it isn't usable, change its look at the same time, for example lower its [`alpha`](../api/view.md#instance-properties).

## Changing the look while pressed

While a finger is down, make the view change color to tell the user "it was pressed":

```js
const background = new ColorDrawable(Color.WHITE);
card.background = background;
card.addEventListener('touchstart', () => { background.color = 0xffe0e0e0 | 0; });
card.addEventListener('touchend', () => { background.color = Color.WHITE; });
card.addEventListener('touchcancel', () => { background.color = Color.WHITE; });
card.addEventListener('click', () => console.log('Tapped'));
```

**Effect**: When a finger is pressed down, `card` turns light gray, and when it lifts it turns white again; tapping once prints `Tapped` as usual.

- Listen to all three touch events: when the gesture is taken away by a scrollable parent view, the view receives `touchcancel` and no `touchend`.
- As long as you don't call `e.preventDefault()` in `touchstart`, listening to touch events doesn't prevent `click` or `longclick`; calling `e.preventDefault()` suppresses the view's default pressed state and `click`.
- When a finger is held on a tappable view, the system also sets [`isPressed`](../api/view.md#instance-properties) to `true`. There is no event when it changes, so to change the look as the press happens, listen to touch events.

## Reading the finger's position

```js
card.addEventListener('touchstart', (e) => {
  const p = e.pointers[0];
  console.log(p.x.toFixed(1), p.y.toFixed(1), p.screenX.toFixed(1), p.screenY.toFixed(1));
});
```

**Effect**: Pressing `card` once prints the position of the finger relative to `card`, then its position relative to the screen, in native pixels (`px`).

There are four touch events, and the event object of each is a [`MotionEvent`](../api/motion-event.md):

| Event | When |
| --- | --- |
| [`touchstart`](../api/view.md#events) | A finger is pressed down |
| [`touchmove`](../api/view.md#events) | A finger that is down moves |
| [`touchend`](../api/view.md#events) | A finger lifts |
| [`touchcancel`](../api/view.md#events) | The gesture is taken away midway by another view |

- [`pointers`](../api/motion-event/pointers.md) holds every finger on the screen: `x` and `y` are relative to this view, `screenX` and `screenY` are relative to the screen (all in `px`), and there are also pressure, contact area and so on.
- [`downTime`](../api/motion-event/downtime.md) and [`eventTime`](../api/motion-event/eventtime.md) are the time of the press and the time of this event, in milliseconds, so they can be subtracted directly to calculate hold duration.
- Touch events are dispatched synchronously and can be canceled: calling `e.preventDefault()` cancels the host view's default pressed state, `click`, and `longclick` for this gesture.

### Which view the touch goes to

When a finger presses down, a view claims the gesture if its `touchstart` listener calls `e.preventDefault()` or if the view handles touch natively (for example `isClickable = true`, `isLongClickable = true`, or a clickable control such as `Button`): later `touchmove` and `touchend` events stay on that view and do not reach its parent.

```js
page.addEventListener('touchstart', () => console.log('Outer'));
card.isClickable = true;
const onInner = () => console.log('Inner');
card.addEventListener('touchstart', onInner);
```

**Effect**: Tapping `card` prints only `Inner`. Setting `card.isClickable = false` without calling `e.preventDefault()` in `touchstart` lets Android pass the press up to the parent view instead.

- If a non-clickable view only listens to touch events without `isClickable = true` or calling `e.preventDefault()` in `touchstart`, Android does not deliver subsequent `touchmove` or `touchend` events to it.
- A parent container can take the gesture away midway via `touchIntercept` or `touchintercept`, see [Intercepting touches in a parent container](#intercepting-touches-in-a-parent-container).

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

- Use `screenX` and `screenY` (`px`) to work out how far the finger has moved. `x` and `y` are relative to the view itself, and once the view moves with the finger, the finger's position relative to it barely changes.
- [`translationX`](../api/view.md#instance-properties) and [`translationY`](../api/view.md#instance-properties) shift the view away from where the layout put it, in `px`, without affecting the positions of other views.
- When a finger moves, the system accumulates several samples into one `touchmove`, and the earlier samples are in [`history`](../api/motion-event/history.md). To move a view with the finger you only need the latest position; when drawing a handwriting trail, use `history` too, so the line is smooth.

## Intercepting touches in a parent container

A parent container can intercept gestures automatically via the declarative [`touchIntercept`](../api/view-group.md#instance-properties) property, or decide dynamically on each touch frame by listening to [`touchintercept`](../api/view-group.md#events):

```js
page.touchIntercept = 'vertical';
page.addEventListener('touchmove', (e) => {
  console.log('Parent took over move:', e.pointers[0].y.toFixed(1));
});
```

**Effect**: Tapping a child view passes through to the child as usual; dragging vertically past the system touch slop sends `touchcancel` to the child and routes subsequent moves to `page`.

- Available `touchIntercept` modes: `'none'` (default), `'always'`, `'vertical'`, `'horizontal'`, and `'drag'`.
- When you need custom coordinate checks, leave `touchIntercept` at `'none'` and listen to `touchintercept`, calling `e.preventDefault()` when the condition is met.

### Dragging inside a scrollable container

When a view inside a [`ScrollView`](../api/scroll-view.md) listens to touch events and a finger moves some distance in the scroll direction, the `ScrollView` takes the gesture away and scrolls itself: the view receives `touchcancel` and afterward doesn't receive `touchend`. To stop parent containers from intercepting during an ongoing gesture, call [`requestDisallowInterceptTouchEvent(true)`](../api/view.md#instance-methods) inside `touchstart` or `touchmove`:

```js
card.addEventListener('touchstart', () => {
  card.requestDisallowInterceptTouchEvent(true);
});
card.addEventListener('touchmove', (e) => console.log(e.pointers[0].y.toFixed(1)));
card.addEventListener('touchend', () => {
  card.requestDisallowInterceptTouchEvent(false);
  console.log('Released');
});
```

**Effect**: While pressing on `card` and dragging, `ScrollView` does not steal the gesture midway, and `card` keeps printing the finger's position until release.

Only call it on views that genuinely handle dragging themselves, or pass `false` when reaching an edge to hand the gesture back to the outer container.

## Multiple fingers

[`pointers`](../api/motion-event/pointers.md) holds every finger on the screen. The `id` of the same finger doesn't change from press to lift; recognize a finger by its `id`, not by its position in the array.

```js
card.addEventListener('touchstart', (e) => {
  const index = e.actionIndex ?? 0;
  const pointer = e.pointers[index];
  if (!pointer) return;
  console.log('Finger number ' + e.pointers.length + ' was pressed down, its id is ' + pointer.id);
});
```

**Effect**: Pressing one finger down prints `Finger number 1 was pressed down, its id is 0`.

- When another finger is pressed down or one lifts, `touchstart` and `touchend` are dispatched once each, and [`actionIndex`](../api/motion-event/actionindex.md) points to the finger that was pressed down or lifted.

## Vibrating once

```js
card.addEventListener('click', () => {
  const vibrated = card.performHapticFeedback('confirm');
  console.log(vibrated);
});
```

**Effect**: Tapping `card` makes the phone vibrate once in the "confirm" pattern and prints `true` or `false`.

- The argument is the vibration pattern, such as `'confirm'`, `'reject'` or `'longPress'`; for all the values see [`performHapticFeedback()`](../api/view.md#instance-methods).
- When the view's [`isHapticFeedbackEnabled`](../api/view.md#instance-properties) is `false`, it doesn't vibrate and returns `false`; pass `{ ignoreViewSetting: true }` to ignore the view setting.
- The view must be attached to a window.

## Triggering a tap from code

```js
card.addEventListener('click', () => console.log('Tapped'));
console.log(card.performClick());
```

**Effect**: When `card` has a `click` listener, `performClick()` returns `true` and dispatches `click`.

- [`performClick()`](../api/view.md#instance-methods) returns `true` when the view has a `click` listener. [`performLongClick()`](../api/view.md#instance-methods) works the same way and dispatches `longclick`.

## See also

- [`MotionEvent`](../api/motion-event.md): the event object of touch events
- [`TouchInterceptEvent`](../api/touch-intercept-event.md): event object when a parent container intercepts touches
- [`View`](../api/view.md): touch-related properties and events
- [Making views move](animation.md): `animate()`
- [Making a scrollable activity](scrolling.md)
