---
type: reference
native: "android.view.View.AccessibilityDelegate#performAccessibilityAction"
---

# `AccessibilityActionEvent`：`arguments` 属性

**`arguments`** 属性是操作带的参数：读屏（TalkBack）要视图调到哪个值、改成什么文字、滚到哪一行。只有下表这些标准操作带参数。

## 值

一个冻结的对象，或者 `null`。

| 操作 | `arguments` 的成员 |
| --- | --- |
| `'setProgress'` | `value`：新的值，单位和 [`accessibilityRangeInfo`](../view.md#实例属性) 一样 |
| `'setText'` | `text`：新的文字 |
| `'setSelection'` | `start`、`end`：选中的那一段，UTF-16 的下标，`end` 不含。两个都是 `null` 是去掉选区 |
| `'scrollToPosition'` | `row`、`column`：滚到第几行第几列，从 0 数 |
| `'moveWindow'` | `x`、`y`：窗口挪到屏幕上的哪里，原生像素（`px`） |
| `'nextAtMovementGranularity'`、`'previousAtMovementGranularity'` | `granularity`：按什么移动，`'character'`、`'word'`、`'line'`、`'paragraph'`、`'page'`；`extendSelection`：要不要连着选上，布尔值 |
| `'nextHtmlElement'`、`'previousHtmlElement'` | `element`：跳到哪种网页元素，比如 `'BUTTON'` |
| `'scrollInDirection'` | `direction`：往哪滚，`'backward'`、`'forward'`、`'left'`、`'up'`、`'right'`、`'down'`。Android 14 起才有这个操作 |
| `'pressAndHold'` | `duration`：按住多久，毫秒 |
| `'scrollForward'`、`'scrollBackward'`、`'scrollUp'`、`'scrollDown'`、`'scrollLeft'`、`'scrollRight'` | `amount`：滚多远，看得见的区域的几倍，`1` 是一屏。Android 15 起才带；更老的系统上这六个操作的 `arguments` 是 `null` |

- 只读。给它赋值抛 `TypeError`。
- 上表的操作，`arguments` 一定是对象，表里那几个成员都在；读屏没给的成员是 `null`（`extendSelection` 没给是 `false`，`text` 没给是 `''`）。
- 别的标准操作和自定义操作，`arguments` 是 `null`。
- 用 [`new`](constructor.md) 创建时，是传进去的 `options.arguments` 的一份冻结的副本；没给是 `null`。
- 代码调 [`performAccessibilityAction()`](../view.md#实例方法) 时，是传进去的参数照上表整理之后的样子。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const amount = new View(e.activity);
  amount.layoutParams = new LayoutParams(200, 40);
  amount.contentDescription = '转账金额';
  amount.accessibilityRole = 'slider';
  amount.accessibilityRangeInfo = { type: 'int', min: 0, max: 1000, current: 100 };
  amount.accessibilityActions = [{ action: 'setProgress' }];
  amount.addEventListener('accessibilityaction', (ev) => {
    if (ev.action === 'setProgress' && ev.arguments !== null) {
      console.log('调到', ev.arguments.value);
      ev.preventDefault();
    }
  });
  e.activity.setContentView(amount);
});
```

**效果**：读屏的用户直接给这个滑块一个值（比如 500）时，控制台输出 `调到 500`。

## 对应的 Android API

`AccessibilityDelegate.performAccessibilityAction(host, action, args)` 的 `args`，一个 `Bundle`：

| Java 的键 | JS |
| --- | --- |
| `ACTION_ARGUMENT_PROGRESS_VALUE` | `value` |
| `ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE` | `text` |
| `ACTION_ARGUMENT_SELECTION_START_INT`、`ACTION_ARGUMENT_SELECTION_END_INT` | `start`、`end` |
| `ACTION_ARGUMENT_ROW_INT`、`ACTION_ARGUMENT_COLUMN_INT` | `row`、`column` |
| `ACTION_ARGUMENT_MOVE_WINDOW_X`、`ACTION_ARGUMENT_MOVE_WINDOW_Y`（像素） | `x`、`y`（`px`） |
| `ACTION_ARGUMENT_MOVEMENT_GRANULARITY_INT`、`ACTION_ARGUMENT_EXTEND_SELECTION_BOOLEAN` | `granularity`、`extendSelection` |
| `ACTION_ARGUMENT_HTML_ELEMENT_STRING` | `element` |
| `ACTION_ARGUMENT_DIRECTION_INT`（`View.FOCUS_DOWN` 这些） | `direction`（`'down'` 这些） |
| `ACTION_ARGUMENT_PRESS_AND_HOLD_DURATION_MILLIS_INT` | `duration` |
| `ACTION_ARGUMENT_SCROLL_AMOUNT_FLOAT` | `amount` |

`ACTION_SET_EXTENDED_SELECTION` 的参数是别的视图里文字的位置，不在这张表里，这个操作也不在操作的名字里。

## 参见

- [`action`](action.md)：是哪个操作
- [`performAccessibilityAction()`](../view.md#实例方法)：带参数做一个操作
- [`AccessibilityActionEvent`](../accessibility-action-event.md)
