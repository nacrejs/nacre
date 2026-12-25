---
type: reference
native: "android.view.View#setFocusable"
---

# `View`：`focusable` 属性

**`focusable`** 属性表示视图能不能拿到焦点，以及能用什么方式拿到。焦点表示用户正在操作哪个视图：拿到焦点的输入框接收键盘打的字。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'auto'` | 由系统决定：可点的视图能用硬件键盘和方向键拿到焦点，用手指点不能。大多数视图的默认值 |
| `'notFocusable'` | 拿不到焦点 |
| `'focusable'` | 能用硬件键盘和方向键拿到焦点，用手指点不能 |
| `'focusableInTouchMode'` | 用手指点也能拿到焦点。[`EditText`](../edit-text.md) 的默认值 |

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时也能写。
- 默认值：`'auto'`。`EditText` 是 `'focusableInTouchMode'`，所以用户点输入框就能拿到焦点。
- 用户用手指操作屏幕时，窗口处在触屏模式。这时只有 `'focusableInTouchMode'` 的视图能拿到焦点：用户点它，或者代码调 [`focus()`](focus.md)。别的三个值上 `focus()` 返回 `false`。
- 继承自 `TextView` 的 [`isTextSelectable`](../text-view/istextselectable.md) 设成 `true` 时，系统也会改视图能不能拿焦点。写过 `focusable` 的，以 `focusable` 为准。
- 只有 JS 改它，没有变化事件。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，`focusable` 保持原来的值。

```
[Nacre] focusable has no value "yes"; expected one of: auto / notFocusable / focusable / focusableInTouchMode, ignored
```

## 示例

### 让一段文字能拿到焦点

```js
const label = new TextView();
label.text = '可以拿到焦点的文字';
label.focusable = 'focusableInTouchMode';
```

**效果**：放进页面后，`label.focus()` 返回 `true`。保持默认的 `'auto'` 时返回 `false`。

### 不让输入框拿到焦点

```js
const field = new EditText();
console.log(field.focusable);
field.focusable = 'notFocusable';
console.log(field.focusable);
```

**结果**：控制台先输出 `focusableInTouchMode`，再输出 `notFocusable`。放进页面后，`field.focus()` 返回 `false`，键盘不会为它弹出来。

## 对应的 Android API

Java 的两个开关 `setFocusable(int)` 和 `setFocusableInTouchMode(boolean)` 合成一个属性，四个值是两个开关能组成的四种状态：

| Java | JS |
| --- | --- |
| `setFocusable(View.FOCUSABLE_AUTO)` | `'auto'` |
| `setFocusable(View.NOT_FOCUSABLE)` | `'notFocusable'` |
| `setFocusable(View.FOCUSABLE)`，`setFocusableInTouchMode(false)` | `'focusable'` |
| `setFocusableInTouchMode(true)` | `'focusableInTouchMode'` |

## 参见

- [`focus()`](focus.md)：用代码拿焦点
- [`isFocused`](isfocused.md)：现在有没有焦点
- [枚举](../enums.md)：取值写成字符串的规则
