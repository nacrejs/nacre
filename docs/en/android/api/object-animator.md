---
type: reference
native: android.animation.ObjectAnimator
status: partial
---

# `ObjectAnimator`

**`ObjectAnimator`** is an animation that changes one property of one view over a period of time: on every frame it sets the property ([`propertyName`](object-animator/propertyname.md)) of the target view ([`target`](object-animator/target.md)) to the current value.

It is a subclass of [`ValueAnimator`](value-animator.md); duration, delay, speed curve, repeating and events are the same as for `ValueAnimator`. Three things are added: which view to change, which property to change, and whether to cancel other `ObjectAnimator`s on the same property when starting.

The only properties that can be changed are these. They are all properties on the view, with the same units as on the view:

| Property | Unit |
| --- | --- |
| [`alpha`](view.md#instance-properties) | A ratio from 0 to 1 |
| [`translationX`](view.md#instance-properties), [`translationY`](view.md#instance-properties), [`translationZ`](view.md#instance-properties) | `px` |
| [`scaleX`](view.md#instance-properties), [`scaleY`](view.md#instance-properties) | A multiplier |
| [`rotation`](view.md#instance-properties), [`rotationX`](view.md#instance-properties), [`rotationY`](view.md#instance-properties) | Degrees |
| [`elevation`](view.md#instance-properties) | `px` |
| [`scrollX`](view.md#instance-properties), [`scrollY`](view.md#instance-properties) | `px` |

The target view must be attached to a window before playback can start. If the target leaves the activity during playback (it is taken out of the tree, or the activity is destroyed), that play is canceled. After each play ends, the value you read from that property on the target view in JS matches what is on the screen: when it played to the end it is the end value, and when it was canceled it is the value at the moment of cancellation.

For a view animation that plays only once, [`view.animate()`](view.md#instance-methods) is simpler: it can change several properties at once and returns a `Promise`. For repeated playback, endless repeating, pausing midway, or jumping to a moment, use `ObjectAnimator`.

**Inheritance**: [`EventTarget`](event-target.md) → [`Animator`](animator.md) → [`ValueAnimator`](value-animator.md) → `ObjectAnimator`

## Constructor

[`ObjectAnimator()`](object-animator/constructor.md)

Creates one from an options object; `target`, `propertyName` and `values` are required.

## Instance properties

It also inherits the properties of [`ValueAnimator`](value-animator.md): [`duration`](value-animator/duration.md), [`startDelay`](value-animator/startdelay.md), [`interpolator`](value-animator/interpolator.md), [`repeatCount`](value-animator/repeatcount.md), [`repeatMode`](value-animator/repeatmode.md), [`animatedFraction`](value-animator/animatedfraction.md), [`currentPlayTime`](value-animator/currentplaytime.md), [`isRunning`](value-animator/isrunning.md), [`isStarted`](value-animator/isstarted.md), [`isPaused`](value-animator/ispaused.md).

| Property | Description |
| --- | --- |
| [`target`](object-animator/target.md) | Which view to change |
| [`propertyName`](object-animator/propertyname.md) | Which of its properties to change |
| [`values`](object-animator/values.md) | The values to pass through in order, in the property's unit |
| [`autoCancel`](object-animator/autocancel.md) | Cancel other `ObjectAnimator`s on the same view and the same property when starting |
| [`animatedValue`](object-animator/animatedvalue.md) <small>read-only</small> | The current value, in the property's unit |

## Instance methods

All inherited from [`Animator`](animator.md) and [`ValueAnimator`](value-animator.md): [`start()`](animator/start.md), [`cancel()`](animator/cancel.md), [`end()`](animator/end.md), [`pause()`](animator/pause.md), [`resume()`](animator/resume.md), [`reverse()`](value-animator/reverse.md).

`start()`, `end()`, and `reverse()` require the target view to be attached to a window; they throw `DOMException` (`InvalidStateError`) when the target is a free view.

## Events

All inherited from [`Animator`](animator.md): [`start`](animator/start-event.md), [`update`](animator/update-event.md), [`repeat`](animator/repeat-event.md), [`end`](animator/end-event.md), [`cancel`](animator/cancel-event.md), [`pause`](animator/pause-event.md), [`resume`](animator/resume-event.md).

When the target view leaves the window during playback, `cancel` and `end` are dispatched.

## Examples

### Swing a card back and forth

Starting from a blank app, make a line of text move left and right, repeating forever.

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout(e.activity);
  root.orientation = 'vertical';
  root.setPadding(24, 160, 24, 24);
  const card = new TextView(e.activity);
  card.text = 'Swing';
  card.setTextSize(0, 48);
  root.addView(card);
  e.activity.setContentView(root);

  const swing = new ObjectAnimator({
    target: card,
    propertyName: 'translationX',
    values: [0, 80],
    duration: 600,
    repeatCount: Infinity,
    repeatMode: 'reverse',
  });
  swing.start();
});
```

**Effect**: After the activity appears, "Swing" moves back and forth between its original position and 80 px to the right, without stopping.

### Read the value midway through an animation

```js
application.addEventListener('activitycreate', async (e) => {
  const box = new TextView(e.activity);
  box.text = 'Move';
  e.activity.setContentView(box);

  const slide = new ObjectAnimator({
    target: box,
    propertyName: 'translationY',
    values: [0, 200],
    duration: 1000,
    interpolator: new LinearInterpolator(),
  });
  slide.start();
  await new Promise((resolve) => setTimeout(resolve, 400));
  console.log(box.translationY);
});
```

**Result**: The console prints a number between 0 and 200. While the view is in an activity, the property the animation changes reads as the value currently on the screen.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ObjectAnimator.ofFloat(view, "translationX", 0f, 80f)` | `new ObjectAnimator({ target: view, propertyName: 'translationX', values: [0, 80] })`, values in `px` |
| `ObjectAnimator.ofFloat(view, View.ALPHA, 0f, 1f)` | `new ObjectAnimator({ target: view, propertyName: 'alpha', values: [0, 1] })` |
| `ObjectAnimator.ofInt(view, "scrollY", 120)` | `new ObjectAnimator({ target: view, propertyName: 'scrollY', values: [120] })`, values in `px` |
| `animator.setAutoCancel(true)` | `animator.autoCancel = true` |
| `animator.setTarget(view)` | `animator.target = view` |

Java can change any property that has a setter, by name; in JS you can only change the properties in the table above.

## See also

- [`ValueAnimator`](value-animator.md): duration, speed curve, repeating
- [`View.animate()`](view.md#instance-methods): view animation that plays only once
- [Making views move](../guides/animation.md)
