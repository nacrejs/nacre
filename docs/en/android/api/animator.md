---
type: reference
native: android.animation.Animator
status: partial
---

# `Animator`

**`Animator`** represents an animation that can be played over and over: over a period of time it computes a series of values along a speed curve. It manages starting, canceling, jumping to the end, pausing and resuming, and dispatches events at those moments.

`Animator` is an abstract class. What you use are its two subclasses:

- [`ValueAnimator`](value-animator.md): computes a series of numbers or colors over a period of time. Read the current value in the `update` event and decide for yourself what to do with it.
- [`ObjectAnimator`](object-animator.md): changes one property of one view over a period of time.

Once built, an animator can be played many times, and each completed play dispatches an `end`, so its ending is signaled by an event. For an animation that plays once and only changes view properties, use [`view.animate()`](view.md#instance-methods), which returns a `Promise`.

An animator has nothing to do with activities: once created it can be read, written and played, and there is no free or attached state. Only an `ObjectAnimator` requires its target view to be in an activity before it can start playing.

**Inheritance**: [`EventTarget`](event-target.md) → `Animator`

For how to build animations with them, see the guide [Making views move](../guides/animation.md).

## Constructor

It cannot be created with `new`. `new Animator()` throws `TypeError`:

```
Illegal constructor: Animator is abstract and cannot be constructed; use ValueAnimator or ObjectAnimator
```

Create a [`ValueAnimator`](value-animator.md) or an [`ObjectAnimator`](object-animator.md).

## Instance methods

| Method | Description |
| --- | --- |
| [`start()`](animator/start.md) | Starts playing from the beginning |
| [`cancel()`](animator/cancel.md) | Stops at the current value, dispatches `cancel` and `end` |
| [`end()`](animator/end.md) | Jumps straight to the end, dispatches `end` |
| [`pause()`](animator/pause.md) | Pauses |
| [`resume()`](animator/resume.md) | Continues from where it paused |

`ValueAnimator` also has [`reverse()`](value-animator/reverse.md): plays back toward the start.

## Events

| Event | When it is dispatched |
| --- | --- |
| [`start`](animator/start-event.md) | A play starts |
| [`end`](animator/end-event.md) | A play ends: it reached the end, jumped to the end, or was canceled |
| [`cancel`](animator/cancel-event.md) | It was canceled; `end` is dispatched right after |
| [`repeat`](animator/repeat-event.md) | The next repetition starts |
| [`pause`](animator/pause-event.md) | It was paused |
| [`resume`](animator/resume-event.md) | It continued from a pause |
| [`update`](animator/update-event.md) | The value for this frame was computed |

## Order of events

The event objects are plain [`Event`](event.md) objects whose `target` is this animator, and they cannot be canceled. Events are dispatched after the thing happens, not synchronously inside methods such as `start()`: when the next line of code runs after `start()` returns, `start` has not been received yet.

| How it played | Events received |
| --- | --- |
| Played to the end | `start`, several `update`, `end` |
| One repetition (`repeatCount` is 1) | `start`, `repeat`, `end` |
| `cancel()` called while playing | `start`, `cancel`, `end` |
| `end()` called before it started | `start`, `end` |
| `pause()` then `resume()` called while playing | `pause`, `resume` |

Listening to `end` alone is enough to know that each play has ended. To tell whether it reached the end or was canceled, also listen to `cancel`: `cancel` always arrives before the `end` of the same play.

## You don't need to keep a reference while it plays

An animator that is playing is not garbage collected: with no variable referencing it, it still plays to the end and dispatches `end`. After it finishes, an animator with no references is collected automatically.

## Examples

```js
const fade = new ValueAnimator({ values: [0, 1], duration: 200 });
fade.addEventListener('start', () => { console.log('Started'); });
fade.addEventListener('end', () => { console.log('Ended'); });
fade.start();
```

**Result**: The console prints `Started` first, and about 200 ms later prints `Ended`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `animator.addListener(new AnimatorListenerAdapter() { … })` | `animator.addEventListener('start' / 'end' / 'cancel' / 'repeat', …)` |
| `animator.addPauseListener(…)` | `animator.addEventListener('pause' / 'resume', …)` |
| `valueAnimator.addUpdateListener(…)` | `animator.addEventListener('update', …)` |
| `animator.start()`, `cancel()`, `end()`, `pause()`, `resume()` | Methods with the same names |

Callbacks that take parameters in Java, such as `onAnimationEnd(Animator animation, boolean isReverse)`, are events without data in JS: to learn the state, read the animator's properties.

## See also

- [`ValueAnimator`](value-animator.md), [`ObjectAnimator`](object-animator.md): the two subclasses you can create
- [`View.animate()`](view.md#instance-methods): a view animation that plays once, returning a `Promise`
- [Making views move](../guides/animation.md)
