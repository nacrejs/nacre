---
type: reference
native: "android.view.WindowInsetsAnimationController#finish"
---

# `WindowInsetsAnimationController`：`finish()` 方法

**`finish()`** 方法结束当前交互控制，让窗口停在完全显示或完全隐藏的状态。

## 语法

```
finish(shown)
```

### 参数

**`shown`**

布尔值（按 `Boolean()` 转换）：`true` 表示停在显示状态，`false` 表示停在隐藏状态。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 没有传 `shown`。

**`DOMException`**（`InvalidStateError`）

- 控制器已经结束或已被取消。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.finish(true);
```

**结果**：结束控制并停在软键盘完全显示的状态，之后派发 [`finish`](finish-event.md) 事件。

## 对应的 Android API

`WindowInsetsAnimationController.finish(boolean shown)`。

## 参见

- [`setInsetsAndAlpha()`](setinsetsandalpha.md)
- [`finish`](finish-event.md)、[`isFinished`](isfinished.md)
