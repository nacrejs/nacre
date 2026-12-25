---
type: reference
native: "android.view.View.OnFocusChangeListener#onFocusChange"
---

# `View`：`focus` 事件

**`focus`** 事件在视图拿到焦点之后派发。

## 语法

```
view.addEventListener('focus', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`type` 是 `'focus'`，`target` 是拿到焦点的视图。不能取消，不带别的字段。

## 什么时候派发

- 用户点输入框，输入框拿到焦点之后。
- 代码调 [`focus()`](focus.md) 并且返回 `true` 之后。
- 不在拿到焦点的当场派发：当前正在执行的代码结束之后，才执行监听器。监听器执行时 [`isFocused`](isfocused.md) 已经是 `true`。
- 只派发给拿到焦点的那个视图，不派发给它的父视图。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

```js
const box = new GradientDrawable();
box.color = '#f2f3f5';
box.cornerRadius = 8;

const field = new EditText();
field.background = box;
field.addEventListener('focus', () => {
  box.strokeWidth = 2;
  box.strokeColor = '#3366cc';
});
field.addEventListener('blur', () => {
  box.strokeWidth = 0;
});
```

**效果**：放进页面后，输入框拿到焦点时出现一圈 2 dp 的蓝色边框，失去焦点时边框消失。

## 对应的 Android API

`View.setOnFocusChangeListener()` 装的 `OnFocusChangeListener` 的 `onFocusChange(v, hasFocus)`：`hasFocus` 是 `true` 时这里派发 `focus`，是 `false` 时派发 [`blur`](blur-event.md)。

## 参见

- [`blur`](blur-event.md)：失去焦点
- [`isFocused`](isfocused.md)：现在有没有焦点
- [`focus()`](focus.md)：用代码拿焦点
