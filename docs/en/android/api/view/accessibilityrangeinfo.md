---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setRangeInfo"
---

# `View`: `accessibilityRangeInfo` property

The **`accessibilityRangeInfo`** property tells the screen reader (TalkBack) what value this view has within a range: sliders, progress bars and ratings made of views rely on it to have the screen reader say things like "30 percent".

## Value

An object, or `null` (not something with a range):

| Member | What it is |
| --- | --- |
| `type` | How the screen reader reads the value; required, see the table below |
| `min` | The lower limit, a number. Left out or `null`: no lower limit |
| `max` | The upper limit, a number. Left out or `null`: no upper limit |
| `current` | The current value, a number; required. It must be between `min` and `max` (both included) |

`type`:

| Value | Meaning |
| --- | --- |
| `'int'` | Whole numbers, such as the 0 to 15 steps of a volume |
| `'float'` | Decimals |
| `'percent'` | A percentage |
| `'indeterminate'` | A progress bar that doesn't know its progress and keeps spinning. Leave out `min`, `max` and `current` (or write them all as `null`). Android 16 and later only |

The unit is up to the app: for a progress bar with `min` 0 and `max` 100, writing 30 as `current` means 30.

- Readable: yes. Reads back a frozen object with all four members: a `min` or `max` not written is `null`, and the three values of `'indeterminate'` are all `null`. As long as no new value has been written, every read gives the same object.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. What is written is a copy: changing the original object afterwards doesn't affect it.
- Default: `null`.
- Each write replaces the whole object: to change only `current`, write `type`, `min` and `max` along with it.
- If it is changed while the view is in an activity, the screen reader is told right away; 200 milliseconds later a "selected" accessibility event is sent, as the system's progress bars do, which is what the screen reader reads the new value from. Several changes in a row send it once.
- It only changes the value the screen reader says, not how the view looks, and it doesn't make the view draggable: how the slider is drawn and how a finger drag changes the value are still up to the app. When a screen reader user adjusts the value, [`accessibilityaction`](accessibilityaction-event.md) is dispatched on the view: swiping up or down is `'scrollForward'` / `'scrollBackward'`, giving a value directly is `'setProgress'`; the listener changes this property and calls `preventDefault()`.
- It is usually used together with the `'slider'` and `'progressbar'` types of [`accessibilityRole`](accessibilityrole.md).

### Invalid values

An unrecognized `type` name (misspelled, or `'indeterminate'` on a system that doesn't have it) doesn't throw. The console prints a warning listing every name available on this system version, and the value doesn't change:

```
[Nacre] accessibilityRangeInfo.type has no value "integer"; expected one of: int / float / percent / indeterminate, ignored
```

Other mistakes throw, and the value doesn't change:

| What was written | Exception |
| --- | --- |
| Not an object, and not `null` (`'abc'`, `5`) | `TypeError`: `accessibilityRangeInfo: expected an object like { type, min, max, current } or null, got "abc"` |
| No `type` | `TypeError`: `accessibilityRangeInfo: type is required` |
| No `current`, or `null` | `TypeError`: `accessibilityRangeInfo: current is required` |
| A number that doesn't convert to a finite number (`'abc'`, `Infinity`) | `TypeError`: `accessibilityRangeInfo.current: expected a finite number, got "abc"` |
| `'indeterminate'` with `min`, `max` or `current` | `TypeError`: `accessibilityRangeInfo: an indeterminate range takes no min, max or current` |
| `min` greater than `max` | `RangeError`: `accessibilityRangeInfo: min 10 is greater than max 0` |
| `current` outside the range | `RangeError`: `accessibilityRangeInfo: current -1 is outside min 0 and max 10` |

Numbers are converted with `Number()`: `'30'` gives 30. For no limit write `null`, not `Infinity`.

## Examples

```js
const volume = new View();
volume.contentDescription = 'Volume';
volume.accessibilityRole = 'slider';
volume.accessibilityRangeInfo = { type: 'int', min: 0, max: 15, current: 6 };
volume.accessibilityActions = [{ action: 'setProgress' }];
volume.addEventListener('accessibilityaction', (e) => {
  const range = volume.accessibilityRangeInfo;
  if (range === null || range.type === 'indeterminate' || range.min === null || range.max === null) return;
  let next = range.current;
  if (e.action === 'scrollForward') next = Math.min(range.max, next + 1);
  else if (e.action === 'scrollBackward') next = Math.max(range.min, next - 1);
  else if (e.action === 'setProgress' && e.arguments !== null && typeof e.arguments.value === 'number') {
    next = Math.min(range.max, Math.max(range.min, Math.round(e.arguments.value)));
  } else return;
  volume.accessibilityRangeInfo = { ...range, current: next };
  e.preventDefault();
});
console.log(JSON.stringify(volume.accessibilityRangeInfo));
```

**Effect**: The console prints `{"type":"int","min":0,"max":15,"current":6}`. After it is put in an activity, when the screen reader stops on this view it says "Volume", "slider" and the current value; each swipe up or down raises or lowers the value by one.

## Corresponding Android API

Java's `View` has no method for setting a range: `SeekBar` and `ProgressBar` call `AccessibilityNodeInfo.setRangeInfo(new RangeInfo(type, min, max, current))` themselves in `onInitializeAccessibilityNodeInfo()`. For other views you have to install a `View.AccessibilityDelegate` and call it yourself.

| Java | JS |
| --- | --- |
| `new RangeInfo(RangeInfo.RANGE_TYPE_INT, 0, 15, 6)` | `{ type: 'int', min: 0, max: 15, current: 6 }` |
| `Float.NEGATIVE_INFINITY`, `Float.POSITIVE_INFINITY` (no limit) | `null` |
| `RangeInfo.INDETERMINATE` (Android 16) | `{ type: 'indeterminate' }` |

## See also

- [`accessibilityRole`](accessibilityrole.md): what the screen reader treats it as
- [`accessibilityActions`](accessibilityactions.md): the actions the screen reader offers on the view
- [`AccessibilityActionEvent.arguments`](../accessibility-action-event/arguments.md): the value `'setProgress'` carries
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#sliders-and-progress-bars)
