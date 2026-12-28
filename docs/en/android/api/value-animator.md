---
type: reference
native: android.animation.ValueAnimator
status: partial
---

# `ValueAnimator`

**`ValueAnimator`** represents an animation that computes a series of values over a period of time: it changes from the first to the last value of [`values`](value-animator/values.md), computes the current value on each frame, and dispatches an [`update`](animator/update-event.md) each time. The values can be numbers or colors.

It doesn't change anything directly. Read [`animatedValue`](value-animator/animatedvalue.md) in the `update` listener and decide for yourself what to do with it: change text, change a color, change the properties of several views. To change just one property of one view, its subclass [`ObjectAnimator`](object-animator.md) is simpler; to play once and only change view properties, use [`view.animate()`](view.md#instance-methods).

A `ValueAnimator` is created with options. Its settings (duration, delay, speed curve, repetition) are readable and writable properties, and what you read back is what you wrote; the readings during playback (current value, progress, whether it is playing) are provided by the system and are read-only. The same `ValueAnimator` can be played over and over, and both finishing and canceling dispatch [`end`](animator/end-event.md).

It has nothing to do with activities: once created it can be read, written and played, and it doesn't need to be put in an activity.

**Inheritance**: [`EventTarget`](event-target.md) → [`Animator`](animator.md) → `ValueAnimator`

For how to build animations with it, see the guide [Making views move](../guides/animation.md).

## Constructor

[`ValueAnimator()`](value-animator/constructor.md)

Creates one from an options object; `values` is required.

## Instance properties

Settings:

| Property | Description |
| --- | --- |
| [`values`](value-animator/values.md) | The values it passes through in order: a series of numbers, or a series of colors |
| [`duration`](value-animator/duration.md) | How long one pass takes, in milliseconds |
| [`startDelay`](value-animator/startdelay.md) | How long to wait before starting, in milliseconds |
| [`interpolator`](value-animator/interpolator.md) | The speed curve |
| [`repeatCount`](value-animator/repeatcount.md) | How many times to repeat after the first pass |
| [`repeatMode`](value-animator/repeatmode.md) | Whether repetitions restart or play backward |

Readings during playback:

| Property | Description |
| --- | --- |
| [`animatedValue`](value-animator/animatedvalue.md) <small>read-only</small> | The current value |
| [`animatedFraction`](value-animator/animatedfraction.md) <small>read-only</small> | The current progress, after the speed curve |
| [`currentPlayTime`](value-animator/currentplaytime.md) | Which millisecond it has played to; write it to jump to that moment |
| [`isRunning`](value-animator/isrunning.md) <small>read-only</small> | Whether it is playing (waiting for the delay doesn't count) |
| [`isStarted`](value-animator/isstarted.md) <small>read-only</small> | Whether it has started and not yet ended (waiting for the delay counts) |
| [`isPaused`](value-animator/ispaused.md) <small>read-only</small> | Whether it is paused |

## Instance methods

It also inherits [`start()`](animator/start.md), [`cancel()`](animator/cancel.md), [`end()`](animator/end.md), [`pause()`](animator/pause.md) and [`resume()`](animator/resume.md) from [`Animator`](animator.md).

| Method | Description |
| --- | --- |
| [`reverse()`](value-animator/reverse.md) | Plays backward to the start |

## Events

All inherited from [`Animator`](animator.md):

| Event | When it is dispatched |
| --- | --- |
| [`start`](animator/start-event.md) | A play starts |
| [`update`](animator/update-event.md) | The value for this frame was computed |
| [`repeat`](animator/repeat-event.md) | The next repetition starts |
| [`end`](animator/end-event.md) | A play ends |
| [`cancel`](animator/cancel-event.md) | It was canceled; `end` is dispatched right after |
| [`pause`](animator/pause-event.md), [`resume`](animator/resume-event.md) | It was paused, it continued |

## Examples

### Counting a number up

Starting from a blank app, once the activity appears, make an amount rise from 0 to 1280 over 1 second.

```js
application.addEventListener('activitycreate', (e) => {
  const amount = new TextView(e.activity);
  amount.setTextSize(0, 80);
  amount.text = '0';
  e.activity.setContentView(amount);

  const count = new ValueAnimator({ values: [0, 1280], duration: 1000 });
  count.addEventListener('update', () => {
    const value = count.animatedValue;
    if (typeof value === 'number') amount.text = String(Math.round(value));
  });
  count.start();
});
```

**Effect**: After the activity appears, the number starts rising from 0, slow then fast then slow, and stops at `1280` after 1 second.

### Fading between two colors

```js
application.addEventListener('activitycreate', (e) => {
  const title = new TextView(e.activity);
  title.text = 'Color fade';
  e.activity.setContentView(title);

  const tint = new ValueAnimator({ values: ['#3366cc', '#cc3366'], duration: 800 });
  tint.addEventListener('update', () => {
    const color = tint.animatedValue;
    if (typeof color === 'string') title.setTextColor(Color.parseColor(color));
  });
  tint.start();
});
```

**Effect**: After the activity appears, the text color fades from blue to magenta over 0.8 seconds.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ValueAnimator.ofFloat(0f, 1280f)` | `new ValueAnimator({ values: [0, 1280] })` |
| `ValueAnimator.ofArgb(0xFF3366CC, 0xFFCC3366)` | `new ValueAnimator({ values: ['#3366cc', '#cc3366'] })` |
| `animator.setDuration(1000)` | `animator.duration = 1000`, or give `duration` at construction |
| `animator.setInterpolator(new LinearInterpolator())` | `animator.interpolator = new LinearInterpolator()` |
| `animator.setRepeatCount(ValueAnimator.INFINITE)` | `animator.repeatCount = Infinity` |
| `animator.setRepeatMode(ValueAnimator.REVERSE)` | `animator.repeatMode = 'reverse'` |
| `animator.getAnimatedValue()` | `animator.animatedValue` |
| `animator.setCurrentPlayTime(150)` | `animator.currentPlayTime = 150` |
| `ValueAnimator.getDurationScale()` | [`application.animatorDurationScale`](application.md#instance-properties) |

## See also

- [`Animator`](animator.md): starting, canceling, the order of events
- [`ObjectAnimator`](object-animator.md): change a view's property directly
- [`BaseInterpolator`](base-interpolator.md): speed curves
- [Making views move](../guides/animation.md)
