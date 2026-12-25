---
type: reference
native: "android.view.WindowInsetsAnimationController#setInsetsAndAlpha"
---

# `WindowInsetsAnimationController`：`setInsetsAndAlpha()` 方法

**`setInsetsAndAlpha()`** 方法更新当前受控窗口的边衬（单位 dp）、不透明度和动画进度。

## 语法

```
setInsetsAndAlpha(insets)
setInsetsAndAlpha(insets, alpha)
setInsetsAndAlpha(insets, alpha, fraction)
```

### 参数

**`insets`**

一个 [`Insets`](../insets.md) 对象，或包含可选 `left`、`top`、`right`、`bottom` 数值（单位 dp，未写默认 `0`）的对象。

**`alpha`**

可选的不透明度，范围 `0` 到 `1`。未传时默认 `1`。

**`fraction`**

可选的动画进度，范围 `0` 到 `1`。未传时默认 `0`。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 没有传 `insets`，`insets` 不是对象，或边衬、`alpha`、`fraction` 不是有限数字。

**`RangeError`**

- `alpha` 或 `fraction` 不在 `0` 到 `1` 之间。

**`DOMException`**（`InvalidStateError`）

- 控制器已经结束或已被取消。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.setInsetsAndAlpha({ bottom: ctrl.shownStateInsets.bottom * 0.5 }, 0.8, 0.5);
```

**结果**：软键盘定位在半高、不透明度 0.8。

## 对应的 Android API

`WindowInsetsAnimationController.setInsetsAndAlpha(Insets insets, float alpha, float fraction)`。JS 里边衬使用 dp，由运行时按页面密度换算成像素传给 Java。

## 参见

- [`finish()`](finish.md)
- [`currentInsets`](currentinsets.md)、[`currentAlpha`](currentalpha.md)、[`currentFraction`](currentfraction.md)
