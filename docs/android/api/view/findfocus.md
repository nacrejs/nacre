---
type: reference
native: "android.view.View#findFocus"
---

# `View`：`findFocus()` 方法

**`findFocus()`** 方法返回这个视图自身或它子树里当前拿到焦点的 JS 视图。

## 语法

```
findFocus()
```

### 参数

无。

### 返回值

[`View`](../view.md) 或 `null`。

- 视图自由（未挂进页面）时返回 `null`。
- 当前子树里没有焦点，或焦点不在 JS 创建的视图上时返回 `null`。

## 对应的 Android API

`View.findFocus()`。

## 参见

- [`Activity`：`currentFocus`](../activity/currentfocus.md)
- [`View`：`isFocused`](isfocused.md)
