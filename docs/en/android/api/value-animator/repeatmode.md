---
type: reference
native: "android.animation.ValueAnimator#setRepeatMode"
---

# `ValueAnimator`: `repeatMode` property

The **`repeatMode`** property says whether each repeat of the animation plays from the start or plays backward.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'restart'` | Every pass plays from the first value to the last value |
| `'reverse'` | The direction changes on every repeat: the first pass plays forward, the second plays backward, the third forward again |

- Readable: yes.
- Writable: yes. It can be written at any time; the animator doesn't need to be in an activity.
- Default: `'restart'`.
- It only has an effect when [`repeatCount`](repeatcount.md) is greater than 0.

### Invalid values

Writing a name that isn't in the table doesn't throw. The console prints a warning and the value doesn't change:

```
[Nacre] repeatMode has no value "pingpong"; expected one of: restart / reverse, ignored
```

A wrong `options.repeatMode` in the constructor throws `TypeError`.

## Examples

```js
const breathe = new ValueAnimator({ values: [0.4, 1], duration: 800, repeatCount: Infinity });
breathe.repeatMode = 'reverse';
console.log(breathe.repeatMode);
```

**Result**: The console prints `reverse`. While playing, the value goes back and forth between 0.4 and 1.

## Corresponding Android API

`ValueAnimator.setRepeatMode(int)` and `getRepeatMode()`. `ValueAnimator.RESTART` is written `'restart'`, and `ValueAnimator.REVERSE` is written `'reverse'`.

## See also

- [`repeatCount`](repeatcount.md)
- [Enums](../enums.md)
