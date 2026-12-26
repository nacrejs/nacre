---
type: reference
native: "android.app.Activity#getCurrentFocus"
---

# `Activity`：`currentFocus` 属性

**`currentFocus`** 只读属性返回这个页面里当前拿到焦点的 JS 视图。

## 值

[`View`](../view.md) 或 `null`。

- 可读：是。
- 可写：否。
- 页面销毁后，或当前焦点不在 JS 创建的视图上时，读出 `null`。

## 示例

```js
// 点击空白处收起当前聚焦输入框与键盘
root.addEventListener('click', () => {
  activity.currentFocus?.blur();
});
```

## 对应的 Android API

`Activity.getCurrentFocus()`。

## 参见

- [`View`：`findFocus()`](../view/findfocus.md)
- [`View`：`focus()`](../view/focus.md)、[`blur()`](../view/blur.md)
