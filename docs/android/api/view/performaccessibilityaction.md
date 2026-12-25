---
type: reference
native: "android.view.View#performAccessibilityAction"
---

# `View`：`performAccessibilityAction()` 方法

**`performAccessibilityAction()`** 方法用代码在视图上做一个读屏（TalkBack）的标准操作，和用读屏的用户做了一样：先派发 [`accessibilityaction`](accessibilityaction-event.md) 事件，没有监听器取消，再由系统做这个操作默认的那一步。和网页上的 `element.click()` 一个意思：用代码做一次用户会做的事，监听器照样收到事件。

## 语法

```
performAccessibilityAction(action)
performAccessibilityAction(action, arguments)
```

### 参数

**`action`**

标准操作的名字，字符串，[`accessibilityActions`](accessibilityactions.md#值) 那张表里的名字之一，比如 `'click'`、`'accessibilityFocus'`。先按字符串转换（`String()`）。

自定义操作不能这样做：`{ custom: 'delete' }` 转成字符串后不是表里的名字，抛 `TypeError`。

**`arguments`**

操作带的参数，一个对象，可选。只有带参数的操作看它，成员见 [`AccessibilityActionEvent.arguments`](../accessibility-action-event/arguments.md)；别的操作不看里面写了什么。写 `null` 或 `undefined` 和不写一样。

| 操作 | 要写的 | 可以不写的 |
| --- | --- | --- |
| `'setProgress'` | `value` | |
| `'setText'` | `text`（`null` 是空串） | |
| `'setSelection'` | | `start`、`end`：要写两个都写，都不写是去掉选区 |
| `'scrollToPosition'` | `row` | `column` |
| `'moveWindow'` | `x`、`y`（dp） | |
| `'nextAtMovementGranularity'`、`'previousAtMovementGranularity'` | `granularity` | `extendSelection`，默认 `false` |
| `'nextHtmlElement'`、`'previousHtmlElement'` | `element` | |
| `'scrollInDirection'` | `direction` | |
| `'pressAndHold'` | | `duration`（毫秒） |
| 六个滚动的操作 | | `amount`。Android 15 起才有；更老的系统上不看 |

数按 `Number()` 转换，行、列、下标、毫秒再向零取整；名字（`granularity`、`direction`）先按字符串转换。

### 返回值

布尔值：这个操作有没有被做掉。

- 监听器调了 `preventDefault()`：返回 `true`，系统不做默认的那一步。
- 没有取消：系统做默认的那一步，做成了返回 `true`，这个视图做不了返回 `false`。

几个常用的操作默认做什么：

| 操作 | 默认的那一步 |
| --- | --- |
| `'click'` | 能点的视图上派发 [`click`](click-event.md)，返回 `true`；不能点的返回 `false` |
| `'longClick'` | 能长按的视图上派发 [`longclick`](longclick-event.md)，返回 `true`；不能的返回 `false` |
| `'accessibilityFocus'` | 读屏开着时把读屏的焦点移到这个视图，返回 `true`；读屏没开时返回 `false` |
| `'clearAccessibilityFocus'` | 读屏的焦点在这个视图上时拿掉，返回 `true` |

| `'setText'`、`'setSelection'` | 能编辑的输入框（[`EditText`](../edit-text.md)）上改文字、改选区，返回 `true`；不能编辑的返回 `false` |

别的操作照视图在 Android 上本来的行为；视图本来不做的，返回 `false`。比如普通视图上的 `'setProgress'` 没有默认的那一步，要监听器自己做、再调 `preventDefault()`。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'performAccessibilityAction' on 'View': 1 argument required, but only 0 present.`
- 名字不认识，列出这一版系统上全部可用的名字：`performAccessibilityAction has no value "clik"; expected one of: accessibilityFocus / clearAccessibilityFocus / …`
- `arguments` 不是对象：`performAccessibilityAction: arguments: expected an object, got 5`
- 要写的成员没写：`performAccessibilityAction: arguments.value is required for "setProgress"`
- 数转换出来不是有限的数：`performAccessibilityAction: arguments.value: expected a finite number, got "abc"`
- `setSelection` 只写了 `start`、`end` 中的一个：`performAccessibilityAction: arguments.start and arguments.end are both given or both left out`
- `granularity`、`direction` 的名字不认识：`performAccessibilityAction: arguments.granularity has no value "letter"; expected one of: character / word / line / paragraph / page`

**`RangeError`**

- 行、列、毫秒、滚动的距离是负数：`performAccessibilityAction: arguments.row: -1 is negative`
- `setSelection` 的下标是负数：`performAccessibilityAction: -1, 2 has a negative index`
- `setSelection` 的 `start` 在 `end` 后面：`performAccessibilityAction: start 3 is after end 1`

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'performAccessibilityAction': the view is not attached to an activity`。名字、参数不对时先抛上面的 `TypeError`、`RangeError`。

## 说明

- `accessibilityaction` 在调用的当场派发：`performAccessibilityAction()` 返回之前，监听器已经执行完。监听器里改了 [`accessibilityChecked`](accessibilitychecked.md) 这类状态，调用返回后就是新的值。
- `click`、`longclick` 不在当场派发：调用返回、当前的代码执行完之后，监听器才执行。和 [`performClick()`](performclick.md) 一样。
- 不管视图做不做得了，事件都会派发。
- 读屏没开时，`'nextAtMovementGranularity'` 和 `'previousAtMovementGranularity'` 如果没有被监听器取消，系统默认的那一步会抛 `IllegalStateException`（`Accessibility off. Did you forget to check that?`）。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const send = new TextView();
  send.text = '发送';
  send.addEventListener('accessibilityaction', (ev) => console.log('操作', ev.action));
  send.addEventListener('click', () => console.log('点了'));
  e.activity.contentView = send;
  console.log(send.performAccessibilityAction('click'));
});
```

**结果**：控制台依次输出 `操作 click`、`true`、`点了`。

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText();
  e.activity.contentView = field;
  console.log(field.performAccessibilityAction('setText', { text: '你好' }), field.text);
});
```

**结果**：控制台输出 `true 你好`：和读屏的用户改输入框里的文字一样。

## 对应的 Android API

`View.performAccessibilityAction(int action, Bundle arguments)`。`AccessibilityNodeInfo.ACTION_CLICK` 写成 `'click'`，其余同理。Java 的 `Bundle` 在这里是一个普通对象，键见 [`AccessibilityActionEvent.arguments`](../accessibility-action-event/arguments.md#对应的-android-api)：

| Java | JS |
| --- | --- |
| `Bundle b = new Bundle(); b.putFloat(ACTION_ARGUMENT_PROGRESS_VALUE, 6f);`<br>`view.performAccessibilityAction(ACTION_SET_PROGRESS, b)` | `view.performAccessibilityAction('setProgress', { value: 6 })` |

## 参见

- [`accessibilityaction`](accessibilityaction-event.md)
- [`accessibilityActions`](accessibilityactions.md)：读屏在视图上提供哪些操作
- [`performClick()`](performclick.md)：只派发 `click`
