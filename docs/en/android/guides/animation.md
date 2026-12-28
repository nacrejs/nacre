# Making views move

This page covers how to make views move: fading in and out, moving, scaling, rotating, doing the next thing when an animation ends, changing the speed curve, playing repeatedly, animating values that aren't view properties such as text and colors, and animations computed frame by frame.

There are three ways to write an animation. Pick by what you want to do:

| What you want to do | What to use |
| --- | --- |
| Animate a few of a view's properties to given values, once | [`view.animate()`](../api/view.md#instance-methods), which returns a `Promise` |
| Play one property of a view repeatedly, pause it, or jump to a given moment | [`ObjectAnimator`](../api/object-animator.md) |
| Animate something that isn't a view property: a number, a color, or one value that changes several things | [`ValueAnimator`](../api/value-animator.md) |
| Compute frame by frame by your own rules: positions that follow time, physics simulation | [`requestAnimationFrame()`](../api/request-animation-frame.md) |

## Recommended practices

- **For something that moves once, use `view.animate()` and `await` its result.** It fulfills with `true` when it finishes and with `false` when it is interrupted; what to do afterward goes after the `await`.
- **Start an animation after the view has been put in an activity and attached to a window.** While a view is detached, the `Promise` returned by `animate()` is rejected (`InvalidStateError`), and `start()` on an `ObjectAnimator` throws `InvalidStateError`. Build the UI in `activitycreate`, and start once it is built and put in the activity.
- **Set the start state first, then animate to the end.** `animate()` goes from the property's current value to the given value; to fade in, set `alpha` to 0 first.
- **When the user has turned animations off, animations computed frame by frame have to handle it themselves.** `animate()`, `ValueAnimator`, and `ObjectAnimator` go straight to the end automatically; `requestAnimationFrame()` still runs on every frame, so read [`application.animatorDurationScale`](../api/application.md#instance-properties) yourself.

## A first example

Starting from an empty app: after the activity appears, a title fades in from below, and once the title is in place, a line of explanatory text fades in.

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.setPadding(48, 240, 48, 48);

  const title = new TextView(activity);
  title.text = 'Welcome back';
  title.setTextSize(0, 72);
  // Start: transparent, 48 px below the end position
  title.alpha = 0;
  title.translationY = 48;

  const note = new TextView(activity);
  note.text = 'You stopped at page 12';
  note.setTextSize(0, 42);
  note.alpha = 0;

  root.addView(title);
  root.addView(note);
  activity.setContentView(root);

  // Start the animation after the view is in the activity
  const finished = await title.animate({ alpha: 1, translationY: 0 }, { duration: 400 });
  if (finished) {
    await note.animate({ alpha: 1 }, { duration: 300 });
  }
});
```

**Effect**

- After the activity appears, "Welcome back" moves up from 48 px below while fading in, over 0.4 seconds.
- Once the title is in place, "You stopped at page 12" fades in over 0.3 seconds.

`translationY` is the view's translation from its laid-out position, in `px`, and doesn't affect the positions of other views. The properties `animate()` can animate are `alpha`, `elevation`, `translationX`, `translationY`, `translationZ`, `scaleX`, `scaleY`, `rotation`, `rotationX`, and `rotationY`; see [`animate()`](../api/view.md#instance-methods).

To try one of the sections below on its own, create `card` inside `activitycreate` and put it in the activity first, then follow with that section's code:

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const card = new TextView(activity);
  card.text = 'A card';
  card.setTextSize(0, 52);
  activity.setContentView(card);
  // Put the section's code here
});
```

## Doing the next thing after an animation ends

`await` the `Promise` returned by `animate()` to get a boolean: `true` means it finished, `false` means it was interrupted.

```js
const finished = await card.animate({ alpha: 0 }, { duration: 200 });
if (finished) {
  card.visibility = 'gone';
}
```

**Effect**: `card` fades out over 0.2 seconds, and after it has faded out it no longer takes up space. When it is interrupted (for example, another `animate()` takes over `alpha`), `card` stays where it is.

When it finishes, the property reads exactly the end value you gave: after the code above finishes, `card.alpha` is `0`.

## Animating several properties together

One `animate()` call that writes several properties animates them together, with the same duration and the same speed curve:

```js
await card.animate({ scaleX: 1.2, scaleY: 1.2, rotation: 15 }, { duration: 250 });
```

**Effect**: `card` grows to 1.2 times its size in 0.25 seconds while rotating 15 degrees clockwise.

To move several views together, call `animate()` on each and wait for all of them to finish with `Promise.all()`:

```js
const other = new TextView(activity);
other.text = 'Another card';
// Assuming card and other are both added to a parent container in the activity
const results = await Promise.all([
  card.animate({ translationX: -80 }, { duration: 300 }),
  other.animate({ translationX: 80 }, { duration: 300 }),
]);
console.log(results);
```

**Result**: When both views are in an activity, the two animations start at the same time; after both finish, the console prints `[true, true]`. When `other` isn't in an activity, `Promise.all()` is rejected, and the error's `name` is `InvalidStateError`.

## Waiting before starting

`delay` is how long to wait before starting, in milliseconds. The properties don't change during the wait. Give a group of views an increasing `delay`, and they appear one after another:

```js
const rows = [new TextView(activity), new TextView(activity), new TextView(activity)];
rows.forEach((row, i) => {
  row.text = 'Row ' + (i + 1);
  row.alpha = 0;
});
// After rows are put in an activity:
await Promise.all(rows.map((row, i) =>
  row.animate({ alpha: 1 }, { duration: 200, delay: i * 80 })));
```

**Effect**: The three lines of text fade in one after another, each starting 80 milliseconds after the one before.

## Changing the speed curve

The speed curve decides how the change is distributed over time: constant speed, fast then slow, overshooting and coming back. It is an interpolator, written in `interpolator`. When you don't write one, it speeds up and then slows down.

```js
await card.animate({ translationY: 200 }, {
  duration: 600,
  interpolator: new BounceInterpolator(),
});
```

**Effect**: `card` moves down 200 px and bounces a few times at the bottom before it settles.

The interpolators you can use:

| Interpolator | Curve |
| --- | --- |
| [`LinearInterpolator`](../api/linear-interpolator.md) | Constant speed |
| [`AccelerateInterpolator`](../api/accelerate-interpolator.md) | Faster and faster |
| [`DecelerateInterpolator`](../api/decelerate-interpolator.md) | Slower and slower |
| [`AccelerateDecelerateInterpolator`](../api/accelerate-decelerate-interpolator.md) | Speeds up, then slows down |
| [`AnticipateInterpolator`](../api/anticipate-interpolator.md) | Pulls back a little first, then goes forward |
| [`OvershootInterpolator`](../api/overshoot-interpolator.md) | Goes past the end, then comes back |
| [`AnticipateOvershootInterpolator`](../api/anticipate-overshoot-interpolator.md) | Pulls back first, then goes past the end, then comes back |
| [`BounceInterpolator`](../api/bounce-interpolator.md) | Bounces a few times at the end |
| [`CycleInterpolator`](../api/cycle-interpolator.md) | Goes back and forth a few times along a sine |
| [`PathInterpolator`](../api/path-interpolator.md) | A cubic Bézier curve, the same as CSS `cubic-bezier()` |

When a design gives you a CSS `cubic-bezier(x1, y1, x2, y2)`, copy it into a `PathInterpolator`:

```js
const standard = new PathInterpolator({ x1: 0.2, y1: 0, x2: 0, y2: 1 });
await card.animate({ translationX: 120 }, { duration: 300, interpolator: standard });
```

**Effect**: `card` moves 120 px to the right along the curve `cubic-bezier(0.2, 0, 0, 1)`: it starts fast and slowly comes to rest at the end.

## Stopping midway

Give `animate()` a `signal`; when you abort it, the animation stops at its current position and the `Promise` fulfills with `false`:

```js
const controller = new AbortController();
const moving = card.animate({ translationX: 300 }, { duration: 2000, signal: controller.signal });
// The user tapped "Stop":
controller.abort();
console.log(await moving);
```

**Result**: The console prints `false`, and `card` stops at its position at the moment of the abort.

Calling `animate()` again on the same property makes the new one continue from the current position, and the old one fulfills with `false`. When the user switches states back and forth, just call the new `animate()` without stopping the old one first:

```js
// Expand
void card.animate({ scaleY: 1 }, { duration: 300 });
// Before it has finished expanding, the user taps collapse
void card.animate({ scaleY: 0.5 }, { duration: 300 });
```

**Effect**: `card` shrinks straight to 0.5 times from the size where it was interrupted, without jumping back first.

When a view leaves its activity (it is taken off the tree, or the activity is destroyed), any `animate()` still running on it also fulfills with `false`.

## Playing repeatedly

To repeat forever, pause, and resume, use [`ObjectAnimator`](../api/object-animator.md). It changes one property of one view, is created with options, and can be `start()`ed again and again:

```js
const pulse = new ObjectAnimator({
  target: card,
  propertyName: 'alpha',
  values: [1, 0.4],
  duration: 600,
  repeatCount: Infinity,
  repeatMode: 'reverse',
});
pulse.start();
```

**Effect**: `card` alternates between opaque and 0.4, repeating forever. `repeatMode: 'reverse'` makes each pass play backward instead of jumping back to the start.

To stop, use `cancel()`: the property stays at its current value. Use `end()`: the property goes straight to the end value. `pause()` and `resume()` pause and continue. When it ends, the [`end`](../api/animator/end-event.md) event is dispatched; when it is canceled, [`cancel`](../api/animator/cancel-event.md) is dispatched first and then `end`:

```js
const blink = new ObjectAnimator({
  target: card,
  propertyName: 'alpha',
  values: [1, 0.4],
  duration: 600,
  repeatCount: Infinity,
  repeatMode: 'reverse',
});
blink.addEventListener('end', () => {
  console.log('Stopped, alpha is', card.alpha);
});
blink.start();
setTimeout(() => { blink.cancel(); }, 3000);
```

**Result**: `card` blinks for 3 seconds and then stops, and the console prints `Stopped, alpha is` and the opacity at the moment of the cancel.

When the activity is destroyed, an `ObjectAnimator` that is still playing is canceled, and `cancel` and `end` are dispatched.

## Animating other values

[`ValueAnimator`](../api/value-animator.md) only computes values and doesn't change anything: it dispatches an [`update`](../api/animator/update-event.md) event on every frame, and in the listener you read [`animatedValue`](../api/value-animator/animatedvalue.md) and use it to change text, colors, or several views yourself.

```js
const total = new TextView(activity);
total.setTextSize(0, 80);
const count = new ValueAnimator({ values: [0, 1280], duration: 1000 });
count.addEventListener('update', () => {
  const value = count.animatedValue;
  if (typeof value === 'number') total.text = '¥' + Math.round(value);
});
count.start();
```

**Effect**: After `total` is put in an activity, the amount rises from ¥0 to ¥1280 in 1 second.

When `values` are written as colors, what is computed is the color between the two:

```js
const tint = new ValueAnimator({ values: ['#3366cc', '#cc3366'], duration: 800 });
tint.addEventListener('update', () => {
  const color = tint.animatedValue;
  if (typeof color === 'string') card.setTextColor(Color.parseColor(color));
});
tint.start();
```

**Effect**: The text color of `card` fades from blue to magenta in 0.8 seconds.

A `ValueAnimator` doesn't need to be put in an activity; it can play as soon as it is created.

## Running code on every frame

[`requestAnimationFrame()`](../api/request-animation-frame.md) makes a callback run once before the next frame is drawn. To run on every frame, request the next frame again inside the callback. Compute progress from the time the callback receives, not from a frame count:

```js
let start = -1;
let handle = 0;
/** @param {number} time */
function step(time) {
  if (start < 0) start = time;
  const t = (time - start) / 1000;
  // Half a turn per second, forever
  card.rotation = (t * 180) % 360;
  handle = requestAnimationFrame(step);
}
handle = requestAnimationFrame(step);

// When you no longer need it:
setTimeout(() => cancelAnimationFrame(handle), 5000);
```

**Effect**: `card` rotates at a constant speed, half a turn per second, and stops after 5 seconds.

The `time` the callback receives is in milliseconds and uses the same clock as [`performance.now()`](../api/performance.md). To cancel, use the handle returned by the most recent request.

## When the user has turned animations off

When the user turns on "Remove animations" in the accessibility settings, [`application.animatorDurationScale`](../api/application.md#instance-properties) is 0:

- `animate()` goes to the end right away and fulfills with `true`.
- `ValueAnimator` and `ObjectAnimator` end as soon as they start and dispatch `end`.
- `requestAnimationFrame()` is not affected and still runs on every frame.

So animations computed frame by frame have to check for themselves:

```js
if (application.animatorDurationScale === 0) {
  card.rotation = 0;
} else {
  requestAnimationFrame(() => { card.rotation = 10; });
}

application.addEventListener('animatordurationscalechange', () => {
  console.log('The animator duration scale changed to', application.animatorDurationScale);
});
```

**Effect**: With animations off, it sets the final look directly; when the user changes the setting, the console prints the new scale.

## See also

- [`View.animate()`](../api/view.md#instance-methods): all the parameters and what happens when interrupted
- [`ObjectAnimator`](../api/object-animator.md), [`ValueAnimator`](../api/value-animator.md), [`Animator`](../api/animator.md): animations that can play repeatedly, and their events
- [`BaseInterpolator`](../api/base-interpolator.md): speed curves, and writing your own
- [`requestAnimationFrame()`](../api/request-animation-frame.md)
- [Units](../api/units.md): `px`, milliseconds, degrees
