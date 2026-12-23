---
type: reference
native: UIViewPropertyAnimator
status: partial
---

# `UIViewPropertyAnimator`

**`UIViewPropertyAnimator`** represents an animation of view properties that can be controlled while it runs: paused, scrubbed to any point, reversed, or continued with a new timing curve.

The properties to change go in the `animations` function, the same as with [`UIView.animateWithDuration()`](ui-view/animatewithduration.md): animatable properties are `alpha`, `frame`, `bounds`, `center`, `transform`, and `backgroundColor`. The difference is that `animateWithDuration()` starts as soon as it is called and can't be controlled until it ends, while `UIViewPropertyAnimator` is an object you create first; when it starts, where it stops, and which direction it goes are all up to your code at any time. A common use is an animation that follows a finger: while the finger drags, change [`fractionComplete`](ui-view-property-animator/fractioncomplete.md); on release, let it play to the end from where it is, or play back to the start.

The same `UIViewPropertyAnimator` can be reused: after it finishes, add new `animations` and start it again.

**Inheritance**: `EventTarget` → `NSObject` → `UIViewPropertyAnimator`

For how to make an animation that follows a finger and plays to the end on release, see the guide [Making an interruptible animation](../guides/interruptible-animations.md).

## Constructor

[`UIViewPropertyAnimator()`](ui-view-property-animator/constructor.md)

Creates an animation that hasn't started yet, from a duration and a timing curve.

## Static methods

[`runningPropertyAnimatorWithDuration()`](ui-view-property-animator/runningpropertyanimatorwithduration.md)

Creates an animation and starts it right away.

## Instance properties

| Property | Description |
| --- | --- |
| [`state`](ui-view-property-animator/state.md) <small>read-only</small> | Which state the animation is in: `'inactive'`, `'active'`, or `'stopped'` |
| [`isRunning`](ui-view-property-animator/isrunning.md) <small>read-only</small> | Whether the animation is moving right now |
| [`fractionComplete`](ui-view-property-animator/fractioncomplete.md) | The progress, from 0 to 1. Writing it while paused jumps the views to that progress |
| [`isReversed`](ui-view-property-animator/isreversed.md) | Whether it plays backward, toward the start |
| [`duration`](ui-view-property-animator/duration.md) <small>read-only</small> | The duration, in seconds |
| [`delay`](ui-view-property-animator/delay.md) <small>read-only</small> | The time to wait before starting, in seconds |
| [`timingParameters`](ui-view-property-animator/timingparameters.md) <small>read-only</small> | The timing curve |
| [`isInterruptible`](ui-view-property-animator/isinterruptible.md) | Whether it can be paused, scrubbed, and reversed |
| [`isUserInteractionEnabled`](ui-view-property-animator/isuserinteractionenabled.md) | Whether animating views respond to touches |
| [`isManualHitTestingEnabled`](ui-view-property-animator/ismanualhittestingenabled.md) | Whether touches are hit-tested against where views are on screen right now |
| [`scrubsLinearly`](ui-view-property-animator/scrubslinearly.md) | Whether views move at a constant rate or along the timing curve when the progress is scrubbed |
| [`pausesOnCompletion`](ui-view-property-animator/pausesoncompletion.md) | Whether it pauses at the end and waits when it finishes playing, instead of ending |
| [`flushUpdates`](ui-view-property-animator/flushupdates.md) | Whether pending layout changes are applied first when the animation starts and ends (iOS 26 and later) |

## Instance methods

Controlling the animation:

| Method | Description |
| --- | --- |
| [`startAnimation()`](ui-view-property-animator/startanimation.md) | Starts, or continues from where it was paused |
| [`startAnimationAfterDelay()`](ui-view-property-animator/startanimationafterdelay.md) | Starts after waiting for a while |
| [`pauseAnimation()`](ui-view-property-animator/pauseanimation.md) | Pauses |
| [`stopAnimation()`](ui-view-property-animator/stopanimation.md) | Stops |
| [`finishAnimationAtPosition()`](ui-view-property-animator/finishanimationatposition.md) | After stopping, decides whether the views stop at the end, at the start, or where they are |
| [`continueAnimationWithTimingParameters()`](ui-view-property-animator/continueanimationwithtimingparameters.md) | After pausing, continues with a new timing curve |

Adding properties to change:

| Method | Description |
| --- | --- |
| [`addAnimations()`](ui-view-property-animator/addanimations.md) | Adds another `animations` function |

## Events

| Event | When it fires |
| --- | --- |
| [`finish`](ui-view-property-animator/finish-event.md) | The animation ends and `state` goes back to `'inactive'`. Fires once each time it finishes playing |
| [`runningchange`](ui-view-property-animator/runningchange-event.md) | `isRunning` changes |

## Concepts

### Three states

[`state`](ui-view-property-animator/state.md) is one of the three below. Which state each method can be called in is on that method's page.

| State | Meaning | How it is entered |
| --- | --- | --- |
| `'inactive'` | Not animating | Just created; the animation ended (`finish` fires); `stopAnimation(true)` |
| `'active'` | Animating, either moving or paused | `startAnimation()`, `pauseAnimation()`, writing `fractionComplete` |
| `'stopped'` | Stopped, waiting for a decision on where the views stop | `stopAnimation(false)` |

After `'stopped'`, you must call [`finishAnimationAtPosition()`](ui-view-property-animator/finishanimationatposition.md) for the animation to end.

### When `animations` runs

The `animations` function given to the constructor and the functions added with [`addAnimations()`](ui-view-property-animator/addanimations.md) are **stored, not run**. The first time the animation enters `'active'`, they run right there, inside the call that makes it enter: `startAnimation()`, `pauseAnimation()`, or writing `fractionComplete`. When that call returns, the properties written already read back as their end values; the change on screen happens afterward.

An exception thrown inside a function propagates unchanged to the caller of that call.

After the animation ends, the functions that ran are not kept. To play it again, first add new functions with `addAnimations()`.

### Not garbage-collected while animating

While the animation isn't `'inactive'`, it isn't garbage-collected even if your code doesn't keep a reference to it: its listeners and the data attached to it stay, and `finish` fires as usual. After the animation ends, it is garbage-collected once nothing references it.

## Examples

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const box = new UIView();
  box.frame = new CGRect(40, 200, 80, 80);
  box.backgroundColor = UIColor.systemOrangeColor;
  page.view.addSubview(box);

  const animator = new UIViewPropertyAnimator(1, {
    curve: 'easeInOut',
    animations() {
      box.center = new CGPoint(280, 240);
      box.alpha = 0.3;
    },
  });
  animator.addEventListener('finish', (ev) => {
    console.log('Ended at', ev.position);
  });
  animator.startAnimation();
});
```

**Effect**:

- Over 1 second, the orange square moves to the right and fades. **How it looks on screen is not verified in the simulator.**
- After the animation ends, the console prints `Ended at end`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `[[UIViewPropertyAnimator alloc] initWithDuration:1 curve:UIViewAnimationCurveEaseInOut animations:^{ … }]` | `new UIViewPropertyAnimator(1, { curve: 'easeInOut', animations() { … } })` |
| `[[UIViewPropertyAnimator alloc] initWithDuration:1 dampingRatio:0.7 animations:nil]` | `new UIViewPropertyAnimator(1, { dampingRatio: 0.7 })` |
| `[[UIViewPropertyAnimator alloc] initWithDuration:1 timingParameters:spring]` | `new UIViewPropertyAnimator(1, { timingParameters: spring })` |
| `[animator addCompletion:^(UIViewAnimatingPosition p) { … }]` | `animator.addEventListener('finish', (e) => { … e.position … })` |
| `animator.fractionComplete = 0.5` | `animator.fractionComplete = 0.5` |
| `animator.reversed = YES` | `animator.isReversed = true` |
| `[animator continueAnimationWithTimingParameters:nil durationFactor:0.5]` | `animator.continueAnimationWithTimingParameters(null, { durationFactor: 0.5 })` |

The ObjC completion handler (`addCompletion:`) is the `finish` event in JS: it fires each time the animation finishes playing, and doesn't need to be added again each time.

## See also

- [Making an interruptible animation](../guides/interruptible-animations.md)
- [`UICubicTimingParameters`](ui-cubic-timing-parameters.md), [`UISpringTimingParameters`](ui-spring-timing-parameters.md): timing curves
- [`UIView.animateWithDuration()`](ui-view/animatewithduration.md): shorter to write for animations that don't need control partway
- [`UIPanGestureRecognizer`](ui-pan-gesture-recognizer.md): the drag gesture; an animation that follows a finger gets the finger's position from it
