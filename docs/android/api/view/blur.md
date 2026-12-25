---
type: reference
native: "android.view.View#clearFocus"
---

# `View`：`blur()` 方法

**`blur()`** 方法让视图放掉焦点。放掉的是[输入框](../edit-text.md)的焦点时，键盘收起。

## 语法

```
blur()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'blur': the view is not attached to an activity`。

## 说明

- 视图自己有焦点，或者它里面的某个视图有焦点时，那个焦点被放掉。都没有焦点时什么都不做。
- 调完马上读 [`isFocused`](isfocused.md)，是 `false`。
- [`blur`](blur-event.md) 事件不在调用的当场派发：`blur()` 返回、当前的代码执行完之后，才执行监听器。
- 放掉焦点的是 `EditText` 时，键盘收起来。
- 用户接了硬件键盘、按过方向键时，窗口不在触屏模式。这时系统放掉焦点之后，会把焦点交给从上往下第一个能拿焦点的视图，可能又是同一个输入框。

## 示例

### 点空白处收起键盘

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  field.hint = '备注';
  root.addView(field);
  root.addEventListener('click', () => {
    field.blur();
  });
  e.activity.contentView = root;
});
```

**效果**：用户点输入框以外的空白处，输入框失去焦点，键盘收起。

## 对应的 Android API

`View.clearFocus()`。放掉的是输入框的焦点时，这里还会收起键盘，不需要另外调 `InputMethodManager.hideSoftInputFromWindow()`。

## 参见

- [`focus()`](focus.md)：拿到焦点
- [`blur`](blur-event.md)：失去焦点的事件
- [做一个输入框](../../guides/text-input.md#用代码拿焦点和收起键盘)
