---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setRangeInfo"
---

# `View`：`accessibilityRangeInfo` 属性

**`accessibilityRangeInfo`** 属性告诉读屏（TalkBack）这个视图在一个范围里取了什么值：用视图拼出来的滑块、进度条、评分，靠它让读屏念出「百分之三十」这类话。

## 值

一个对象，或者 `null`（不是有范围的东西）：

| 成员 | 是什么 |
| --- | --- |
| `type` | 读屏怎么念这个值，必填，见下表 |
| `min` | 下限，数。不写或者写 `null` 是没有下限 |
| `max` | 上限，数。不写或者写 `null` 是没有上限 |
| `current` | 现在的值，数，必填。要在 `min` 和 `max` 之间（含两端） |

`type`：

| 取值 | 意思 |
| --- | --- |
| `'int'` | 整数，比如音量的 0 到 15 格 |
| `'float'` | 小数 |
| `'percent'` | 百分比 |
| `'indeterminate'` | 不知道进度、一直在转的进度条。不写 `min`、`max`、`current`（或者都写 `null`）。Android 16 起才有 |

单位由 App 自己定：`min` 是 0、`max` 是 100 的进度条，`current` 写 30 就是 30。

- 可读：是。读回一个冻结的对象，四个成员都在：没写的 `min`、`max` 是 `null`，`'indeterminate'` 的三个值都是 `null`。没写过新的值时，每次读到同一个对象。
- 可写：是。视图自由时也能写，放进页面时交给系统。写进去的是一份副本：之后改原来的对象不影响它。
- 默认值：`null`。
- 写一次换掉整个对象：只改 `current` 也要把 `type`、`min`、`max` 一起写上。
- 在页面上时改了，马上告诉读屏；再等 200 毫秒派发一次「选中」的无障碍事件，和系统的进度条一样，读屏靠它念出新的值。连着改好几次只派发一次。
- 只改读屏念的值，不改视图的样子，也不让视图会被拖动：滑块怎么画、手指拖动时怎么改值，还是 App 自己做。读屏的用户调值时，视图上派发 [`accessibilityaction`](accessibilityaction-event.md)：上下滑是 `'scrollForward'` / `'scrollBackward'`，直接给一个值是 `'setProgress'`；监听器改这个属性，再调 `preventDefault()`。
- 一般和 [`accessibilityRole`](accessibilityrole.md) 的 `'slider'`、`'progressbar'` 一起用。

### 写错时

`type` 的名字不认识（拼错了，或者是这一版系统没有的 `'indeterminate'`），不抛异常。控制台输出一条警告，列出这一版系统上全部可用的名字，值不变：

```
[Nacre] accessibilityRangeInfo.type has no value "integer"; expected one of: int / float / percent / indeterminate, ignored
```

别的写错抛异常，值不变：

| 写了什么 | 异常 |
| --- | --- |
| 不是对象，也不是 `null`（`'abc'`、`5`） | `TypeError`：`accessibilityRangeInfo: expected an object like { type, min, max, current } or null, got "abc"` |
| 没写 `type` | `TypeError`：`accessibilityRangeInfo: type is required` |
| 没写 `current`，或者写了 `null` | `TypeError`：`accessibilityRangeInfo: current is required` |
| 数转换出来不是有限的数（`'abc'`、`Infinity`） | `TypeError`：`accessibilityRangeInfo.current: expected a finite number, got "abc"` |
| `'indeterminate'` 写了 `min`、`max` 或 `current` | `TypeError`：`accessibilityRangeInfo: an indeterminate range takes no min, max or current` |
| `min` 比 `max` 大 | `RangeError`：`accessibilityRangeInfo: min 10 is greater than max 0` |
| `current` 在范围外 | `RangeError`：`accessibilityRangeInfo: current -1 is outside min 0 and max 10` |

数按 `Number()` 转换：`'30'` 得到 30。没有上下限写 `null`，不写 `Infinity`。

## 示例

```js
const volume = new View();
volume.contentDescription = '音量';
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

**效果**：控制台输出 `{"type":"int","min":0,"max":15,"current":6}`。放进页面后，读屏停在这个视图上时念「音量」「滑块」和现在的值；用户上下滑一次，值加一或者减一。

## 对应的 Android API

Java 的 `View` 没有设范围的方法：`SeekBar`、`ProgressBar` 自己在 `onInitializeAccessibilityNodeInfo()` 里调 `AccessibilityNodeInfo.setRangeInfo(new RangeInfo(type, min, max, current))`。别的视图要装一个 `View.AccessibilityDelegate` 自己调。

| Java | JS |
| --- | --- |
| `new RangeInfo(RangeInfo.RANGE_TYPE_INT, 0, 15, 6)` | `{ type: 'int', min: 0, max: 15, current: 6 }` |
| `Float.NEGATIVE_INFINITY`、`Float.POSITIVE_INFINITY`（没有上下限） | `null` |
| `RangeInfo.INDETERMINATE`（Android 16） | `{ type: 'indeterminate' }` |

## 参见

- [`accessibilityRole`](accessibilityrole.md)：读屏当它是什么
- [`accessibilityActions`](accessibilityactions.md)：读屏在视图上提供哪些操作
- [`AccessibilityActionEvent.arguments`](../accessibility-action-event/arguments.md)：`'setProgress'` 带的值
- [让读屏念对你的界面](../../guides/accessibility.md#滑块和进度条)
