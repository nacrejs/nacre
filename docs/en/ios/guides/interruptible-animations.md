# Making an interruptible animation

This guide covers how to use [`UIViewPropertyAnimator`](../api/ui-view-property-animator.md) to make an animation you can control while it plays: scrub it with a finger, let it finish or go back from where it is on release, and pause, reverse, or stop it partway. Timing curves are described with [`UICubicTimingParameters`](../api/ui-cubic-timing-parameters.md) and [`UISpringTimingParameters`](../api/ui-spring-timing-parameters.md). The details and error cases of each member are on their reference pages.

## Recommended approach

- **For animations that don't need control while they play, use [`UIView.animateWithDuration()`](../api/ui-view/animatewithduration.md).** It is shorter to write, and its Promise fulfills when the animation ends. Use `UIViewPropertyAnimator` only when you need to pause, scrub, or reverse.
- **To follow a finger: pause when the drag begins, change `fractionComplete` during the drag, and continue with `continueAnimationWithTimingParameters()` on release.** The direction of the release decides `isReversed`.
- **Put what should happen after the animation ends in the `finish` event, and use `position` to tell whether it stopped at the end or at the start.** To abandon it partway, use `stopAnimation(false)` plus `finishAnimationAtPosition()`, so that `finish` still arrives.
- **Once an animation finishes playing, it has no `animations` left.** To play it again, first add new ones with `addAnimations()`, or create a new animation. For interfaces that switch back and forth (expand, collapse), create a new one from the current state each time it starts.

## First example

A card peeks out at the bottom of the screen. When the finger drags up, the card follows it up; on release, if the finger flicks up or the card is already past halfway, the card continues to the top; otherwise it goes back to where it was.

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const card = new UIView();
  card.frame = new CGRect(0, 560, 390, 400);
  card.backgroundColor = UIColor.systemIndigoColor;
  page.view.addSubview(card);

  const distance = 300;   // how many pt the card moves up
  const animator = new UIViewPropertyAnimator(0.4, {
    curve: 'easeOut',
    animations() {
      card.transform = CGAffineTransform.translation(0, -distance);
    },
  });
  animator.addEventListener('finish', (ev) => {
    console.log(ev.position === 'end' ? 'Reached the top' : 'Went back');
  });

  const drag = new UIPanGestureRecognizer();
  drag.addEventListener('began', () => {
    animator.pauseAnimation();
  });
  drag.addEventListener('changed', (ev) => {
    const progress = -ev.translation.y / distance;
    animator.fractionComplete = Math.min(1, Math.max(0, progress));
  });
  drag.addEventListener('ended', (ev) => {
    const up = ev.velocity.y < -300 || animator.fractionComplete > 0.5;
    animator.isReversed = !up;
    animator.continueAnimationWithTimingParameters(null, { durationFactor: 0.5 });
  });
  card.addGestureRecognizer(drag);
});
```

**Effect**:

- When the finger holds the card and drags up, the card follows it up, by at most 300 pt.
- On release, if the finger is flicking up, or the card is already past halfway, the card continues to the top, and the console prints `Reached the top`.
- Otherwise the card goes back to where it was, and the console prints `Went back`.
- After it reaches the top or goes back, this animation has ended, and dragging again doesn't move the card. To be able to drag it again and again, create a new animation from the card's current position each time a drag begins; see [Playing the same animation again](#playing-the-same-animation-again).

This code hasn't been run as a whole in the simulator; how it looks on screen is **not verified in the simulator**. Pausing, writing `fractionComplete`, reversing, `continueAnimationWithTimingParameters()`, and the `position` of `finish` have all been run in the acceptance tests.

- `pauseAnimation()` puts the animation into a paused state: an animation that hasn't started runs `animations` at this point, so the properties already read as their end values, while on screen it stays at the start.
- `fractionComplete` is the progress from 0 to 1; writing it while paused jumps the card to that progress.
- `continueAnimationWithTimingParameters(null, …)` continues with the original timing curve, and the rest takes `durationFactor × duration` seconds, here 0.2 seconds.

The sections below reuse `page`, `card`, and `distance` from the first example. To try a section on its own, write these lines first:

```js
const page = new UIViewController();
const card = new UIView();
page.view.addSubview(card);
const distance = 300;
```

## Doing the next thing after an animation ends

When the animation ends, [`finish`](../api/ui-view-property-animator/finish-event.md) fires, and the event's `position` says where the card stopped: `'end'` is the end, `'start'` is the start, and `'current'` is partway.

```js
const fade = new UIViewPropertyAnimator(0.3, {
  animations() { card.alpha = 0; },
});
fade.addEventListener('finish', (e) => {
  if (e.position === 'end') card.removeFromSuperview();
});
fade.startAnimation();
```

**Effect**: The card fades out, and after it finishes it is removed from the view hierarchy.

`finish` doesn't fire inside the call that ends the animation; it fires in the next turn. The same animation fires it once each time it finishes playing, and the listener doesn't need to be added again.

## Pausing and resuming

```js
const slide = new UIViewPropertyAnimator(1, {
  animations() { card.transform = CGAffineTransform.translation(0, -distance); },
});
slide.startAnimation();
slide.pauseAnimation();
console.log(slide.state, slide.isRunning);
slide.startAnimation();
console.log(slide.isRunning);
```

**Result**: First prints `active false`, then `true`. The card stops, then continues from where it stopped.

While paused, [`state`](../api/ui-view-property-animator/state.md) is still `'active'`, and [`isRunning`](../api/ui-view-property-animator/isrunning.md) is `false`.

## Scrubbing the progress

While paused, write [`fractionComplete`](../api/ui-view-property-animator/fractioncomplete.md), and the card jumps to that progress. If the animation hasn't started yet, call `pauseAnimation()` first.

```js
const scrub = new UIViewPropertyAnimator(1, {
  curve: 'easeIn',
  animations() { card.alpha = 0; },
});
scrub.pauseAnimation();
scrub.fractionComplete = 0.5;
```

**Effect**: The card stops half transparent.

[`scrubsLinearly`](../api/ui-view-property-animator/scrubslinearly.md) defaults to `true`: scrubbed to 0.5, the properties are exactly halfway between the start and the end regardless of the timing curve, so the card stays in step with the finger. Set it to `false` to follow the timing curve.

## Playing backward

Set [`isReversed`](../api/ui-view-property-animator/isreversed.md) to `true`, and the animation goes toward the start. When it reaches the start, it ends, `position` is `'start'`, and the properties return to their values before the animation began.

```js
const back = new UIViewPropertyAnimator(0.3, {
  animations() { card.alpha = 0.5; },
});
back.addEventListener('finish', (e) => {
  console.log(e.position, card.alpha);
});
back.startAnimation();
back.pauseAnimation();
back.isReversed = true;
back.startAnimation();
```

**Result**: The card returns to fully opaque, and `start 1` is printed.

## Carrying the finger's speed after release

When continuing with a spring, give it an initial velocity, and the animation starts at the speed the finger had when it lifted, without a hitch. The unit of the initial velocity is "multiples of the full distance per second": the finger's speed (pt per second) divided by the remaining distance (pt).

```js
const lift = new UIViewPropertyAnimator(0.5, {
  animations() { card.transform = CGAffineTransform.translation(0, -distance); },
});
const pull = new UIPanGestureRecognizer();
pull.addEventListener('began', () => {
  lift.pauseAnimation();
});
pull.addEventListener('changed', (ev) => {
  lift.fractionComplete = Math.min(1, Math.max(0, -ev.translation.y / distance));
});
pull.addEventListener('ended', (ev) => {
  const remaining = Math.max(1, (1 - lift.fractionComplete) * distance);
  const spring = new UISpringTimingParameters({
    dampingRatio: 0.8,
    initialVelocity: new CGVector(0, -ev.velocity.y / remaining),
  });
  lift.continueAnimationWithTimingParameters(spring, { durationFactor: 1 });
});
card.addGestureRecognizer(pull);
```

**Effect**: After release, the card rushes to the top at the finger's speed, overshoots a little, and comes back. **Not verified in the simulator.**

- When the finger moves up, `velocity.y` is negative while the card moves toward the end, so the sign is flipped.
- `remaining` is at least 1, to avoid dividing by 0 when the card is already at the top.

## Staying at the end when it finishes

Set [`pausesOnCompletion`](../api/ui-view-property-animator/pausesoncompletion.md) to `true`, and the animation doesn't end when it reaches the end; it stays at the end and waits: afterward it can still be scrubbed or played backward. In this case `finish` doesn't fire; [`runningchange`](../api/ui-view-property-animator/runningchange-event.md) fires instead.

```js
const hold = new UIViewPropertyAnimator(0.3, {
  animations() { card.alpha = 0.5; },
});
hold.pausesOnCompletion = true;
hold.addEventListener('runningchange', () => {
  if (!hold.isRunning && hold.fractionComplete === 1) {
    console.log('Paused at the end');
  }
});
hold.startAnimation();
```

**Effect**: After 0.3 seconds, prints `Paused at the end`, and [`state`](../api/ui-view-property-animator/state.md) is still `'active'`.

To end such an animation, call `stopAnimation(false)` and then `finishAnimationAtPosition()`.

## Stopping partway

[`stopAnimation()`](../api/ui-view-property-animator/stopanimation.md) has two ways to stop:

```js
const half = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { card.alpha = 0; },
});
half.addEventListener('finish', (e) => {
  console.log(e.position);
});
half.pauseAnimation();
half.fractionComplete = 0.5;
setTimeout(() => {
  half.stopAnimation(false);
  half.finishAnimationAtPosition('current');
}, 100);
```

**Effect**: After 0.1 seconds, the card stops half transparent, and `current` is printed.

- After `stopAnimation(false)`, the animation is `'stopped'`, and you must call [`finishAnimationAtPosition()`](../api/ui-view-property-animator/finishanimationatposition.md) to decide whether it stops at the end (`'end'`), at the start (`'start'`), or where it is (`'current'`); then `finish` fires.
- `'current'` takes how the views look as drawn on screen, which is why the example waits 0.1 seconds before stopping: if you stop right after setting `fractionComplete`, the screen hasn't drawn the half-transparent state yet, and the card goes back to the start.
- `stopAnimation(true)` ends it immediately, the views stay as they look right now, and **`finish` doesn't fire**. Use it only when the animation is discarded and nothing needs to be done.

## Playing the same animation again

After the animation finishes playing, its `animations` have already run and aren't kept. Add new ones with [`addAnimations()`](../api/ui-view-property-animator/addanimations.md), then start it again:

```js
const pulse = new UIViewPropertyAnimator(0.15, {
  animations() { card.alpha = 0.5; },
});
pulse.addEventListener('finish', () => {
  console.log('Played once');
});
pulse.startAnimation();

function again() {
  pulse.addAnimations(() => { card.alpha = 1; });
  pulse.startAnimation();
}
setTimeout(again, 500);
```

**Effect**: The card fades, comes back 0.5 seconds later, and the console prints `Played once` twice.

## See also

- [`UIViewPropertyAnimator`](../api/ui-view-property-animator.md)
- [`UICubicTimingParameters`](../api/ui-cubic-timing-parameters.md), [`UISpringTimingParameters`](../api/ui-spring-timing-parameters.md): timing curves
- [Animating views](view-animations.md): animations that don't need control partway
- [Responding to gestures](gestures.md): the drag gesture and the velocity on release
