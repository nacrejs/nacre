---
type: reference
native: android.view.ViewConfiguration
status: partial
---

# `ViewConfiguration`

A **`ViewConfiguration`** represents the thresholds the system uses to judge touch gestures: how far a finger has to move to count as a pan, how fast it has to be moving when lifted to count as a fling, how long a press counts as a long press, and how far apart two taps can be and still count as a double tap.

A [`GestureDetector`](gesture-detector.md) and a [`ScaleGestureDetector`](scale-gesture-detector.md) judge gestures by these thresholds of the activity they are in. When the app judges gestures from touch events itself, read the values here, and your criteria will match the detectors'.

Distances and velocities depend on the screen density, so there is one copy per activity: read it from [`activity.viewConfiguration`](activity/viewconfiguration.md), in [dp](units.md) and dp/s. Time limits are independent of the screen and are static properties on the class, in milliseconds.

**Inheritance**: `ViewConfiguration` doesn't extend any other class.

## Constructor

It can't be created with `new`: `new ViewConfiguration()` throws `TypeError: Illegal constructor: use activity.viewConfiguration`. Each read of [`activity.viewConfiguration`](activity/viewconfiguration.md) gives a new, frozen snapshot.

## Static properties

Time limits, in milliseconds. All are read-only, and each read asks the system.

| Property | Description |
| --- | --- |
| [`ViewConfiguration.tapTimeout`](view-configuration/taptimeout.md) <small>read-only</small> | A finger held down longer than this isn't a tap but a press |
| [`ViewConfiguration.doubleTapTimeout`](view-configuration/doubletaptimeout.md) <small>read-only</small> | The longest gap between two taps that still counts as a double tap |
| [`ViewConfiguration.longPressTimeout`](view-configuration/longpresstimeout.md) <small>read-only</small> | How long a press has to be held to count as a long press |
| [`ViewConfiguration.jumpTapTimeout`](view-configuration/jumptaptimeout.md) <small>read-only</small> | How long to wait to tell a jump tap from a tap |
| [`ViewConfiguration.pressedStateDuration`](view-configuration/pressedstateduration.md) <small>read-only</small> | How long the pressed state is shown after a tap |

## Instance properties

All are read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`touchSlop`](view-configuration/touchslop.md) <small>read-only</small> | How far a finger has to move to count as a pan, in dp |
| [`doubleTapSlop`](view-configuration/doubletapslop.md) <small>read-only</small> | How far apart two taps can be and still count as a double tap, in dp |
| [`pagingTouchSlop`](view-configuration/pagingtouchslop.md) <small>read-only</small> | How far a finger has to move to count as turning a page, in dp |
| [`windowTouchSlop`](view-configuration/windowtouchslop.md) <small>read-only</small> | How far outside a window a touch has to be to count as outside the window, in dp |
| [`hoverSlop`](view-configuration/hoverslop.md) <small>read-only</small> | How far a hovering pointer has to move to count as moving, in dp |
| [`minimumScalingSpan`](view-configuration/minimumscalingspan.md) <small>read-only</small> | How far apart two fingers have to be at least before scaling starts, in dp |
| [`minimumFlingVelocity`](view-configuration/minimumflingvelocity.md) <small>read-only</small> | How fast a finger has to be moving at least when released to count as a fling, in dp/s |
| [`maximumFlingVelocity`](view-configuration/maximumflingvelocity.md) <small>read-only</small> | The maximum velocity of a fling, in dp/s |
| [`ambiguousGestureMultiplier`](view-configuration/ambiguousgesturemultiplier.md) <small>read-only</small> | The multiplier for the thresholds when the intent of a gesture is ambiguous |

## Whether the values change

- A snapshot doesn't change once it is read. After the user changes the display size or the activity's density changes, read `activity.viewConfiguration` again to get values converted by the new density.
- Time limits ask the system on each read. The user can change the long press time limit in the system's accessibility settings.
- There is no event when these values change. Read them when you use them; don't read them once at startup and keep them.

## Examples

### Reading a few commonly used thresholds

Start from a blank app.

```js
application.addEventListener('activitycreate', (e) => {
  const config = e.activity.viewConfiguration;
  console.log(config.touchSlop, config.minimumFlingVelocity.toFixed(1), ViewConfiguration.longPressTimeout);
});
```

**Result**: On a Pixel 6 (Android 17) it prints `8 49.9 400`: a finger that moves more than 8 dp counts as a pan, a release faster than about 50 dp/s counts as a fling, and holding for 400 milliseconds counts as a long press.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ViewConfiguration.get(context)` | `activity.viewConfiguration` |
| `config.getScaledTouchSlop()` | `config.touchSlop` (dp, not pixels) |
| `config.getScaledMinimumFlingVelocity()` | `config.minimumFlingVelocity` (dp/s) |
| `ViewConfiguration.getTapTimeout()` | `ViewConfiguration.tapTimeout` |
| `ViewConfiguration.getLongPressTimeout()` | `ViewConfiguration.longPressTimeout` |

Java's `getScaled…()` methods have the `getScaled` prefix removed and are converted to dp; the static `get…Timeout()` methods are combined into read-only properties.

## See also

- [`activity.viewConfiguration`](activity/viewconfiguration.md): where to read it
- [Responding to touch and gestures](../guides/touch.md#using-the-systems-thresholds)
- [`GestureDetector`](gesture-detector.md): recognizes gestures by these thresholds
